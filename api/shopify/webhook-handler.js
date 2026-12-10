// Shopify webhook handler
// POST /api/shopify/webhook-handler
// Verifies HMAC (if SHOPIFY_WEBHOOK_SECRET is set) and handles inventory updates
// Additionally: when inventory changes, warm the inventory endpoint cache by fetching
// /api/shopify/inventory?variantId=... for affected variants so the edge cache is populated.

import crypto from 'node:crypto';

const SHOPIFY_WEBHOOK_SECRET = process.env.SHOPIFY_WEBHOOK_SECRET || null;
const SHOP_DOMAIN = String(process.env.SHOPIFY_STORE_DOMAIN || '').trim().replace(/^https?:\/\//i, '').replace(/\/$/, '');
const ADMIN_TOKEN = process.env.SHOPIFY_ADMIN_TOKEN;
const VERCEL_URL = process.env.VERCEL_URL;
const PUBLIC_SITE_URL = process.env.PUBLIC_SITE_URL;

async function bufferFromReq(req) {
  const chunks = [];
  let bytes = 0;
  for await (const part of req) {
    const chunk = Buffer.from(part);
    bytes += chunk.length;
    if (bytes > 1024 * 1024) return null;
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

async function fetchJson(url, opts = {}) {
  const res = await fetch(url, { ...opts, redirect: 'error', signal: AbortSignal.timeout(5000) });
  const text = await res.text();
  try {
    return { ok: res.ok, status: res.status, json: JSON.parse(text), text };
  } catch (e) {
    return { ok: res.ok, status: res.status, json: null, text };
  }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Only POST allowed' });

  try {
    const hmacHeader = req.headers['x-shopify-hmac-sha256'];
    const topic = req.headers['x-shopify-topic'] || 'unknown';

    if (!SHOPIFY_WEBHOOK_SECRET) return res.status(500).json({ ok: false, error: 'Webhook verification is not configured' });
    if (!hmacHeader) return res.status(401).json({ ok: false, error: 'Missing HMAC header' });
    const rawBody = await bufferFromReq(req);
    if (!rawBody) return res.status(413).end();
    const hmac = crypto.createHmac('sha256', SHOPIFY_WEBHOOK_SECRET).update(rawBody).digest('base64');
    const expected = Buffer.from(hmac);
    const provided = Buffer.from(String(hmacHeader));
    if (expected.length !== provided.length || !crypto.timingSafeEqual(expected, provided)) {
      console.warn('Webhook HMAC verification failed');
      return res.status(401).json({ ok: false, error: 'HMAC verification failed' });
    }

    const payloadText = rawBody.toString('utf8');
    let payload = null;
    try {
      payload = JSON.parse(payloadText);
    } catch (e) {
      console.warn('Webhook payload not JSON');
    }

    console.log('Received Shopify webhook', topic);

    // Only proceed to warm cache for inventory-related topics
    const inventoryTopics = ['inventory_levels/update', 'inventory_items/update'];
    if (inventoryTopics.includes(topic)) {
      if (!/^[a-z0-9][a-z0-9-]*\.myshopify\.com$/i.test(SHOP_DOMAIN) || !ADMIN_TOKEN) {
        console.warn('Missing SHOP_DOMAIN or ADMIN_TOKEN — cannot look up variants');
        return res.status(200).json({ ok: true, topic, note: 'no admin credentials to warm cache' });
      }

      // extract inventory_item_id(s) from payload
      let inventoryItemIds = [];
      if (payload) {
        if (payload.inventory_item_id) inventoryItemIds.push(String(payload.inventory_item_id));
        if (Array.isArray(payload.inventory_item_ids)) inventoryItemIds = inventoryItemIds.concat(payload.inventory_item_ids.map(String));
        // sometimes payload may nest as inventory_item.id
        if (payload.inventory_item && payload.inventory_item.id) inventoryItemIds.push(String(payload.inventory_item.id));
      }

      inventoryItemIds = [...new Set(inventoryItemIds)].filter((id) => /^\d{1,20}$/.test(id)).slice(0, 10);

      const baseUrl = PUBLIC_SITE_URL || (VERCEL_URL ? `https://${VERCEL_URL}` : null);

      const results = [];

      for (const invId of inventoryItemIds) {
        try {
          // 1) find variants that reference this inventory_item_id
          const variantsUrl = `https://${SHOP_DOMAIN}/admin/api/2024-07/variants.json?inventory_item_ids=${invId}`;
          const vResp = await fetchJson(variantsUrl, { headers: { 'X-Shopify-Access-Token': ADMIN_TOKEN } });
          if (!vResp.ok) {
            results.push({ inventory_item_id: invId, status: 'failed_find_variants', code: vResp.status });
            continue;
          }

          const variants = (vResp.json && vResp.json.variants) || [];
          const variantIds = variants.map((v) => v.id).filter(Boolean);

          // 2) for each variantId, call internal inventory endpoint to warm the cache
          for (const vid of variantIds) {
            try {
              if (!baseUrl) {
                // if we don't have a base url, try to build from host header
                const host = req.headers.host;
                if (host) {
                  console.warn('No PUBLIC_SITE_URL/VERCEL_URL, using request host to call internal endpoint');
                }
              }

              // use absolute path based on baseUrl if available, else use absolute path with host
              const inventoryEndpoint = baseUrl
                ? `${baseUrl.replace(/\/$/, '')}/api/shopify/inventory?variantId=${vid}`
                : `https://${SHOP_DOMAIN.replace(/^(?:https?:\/\/)?/, '')}/api/shopify/inventory?variantId=${vid}`;

              // Note: the fallback above using SHOP_DOMAIN is unlikely correct for internal endpoint; recommended to set PUBLIC_SITE_URL.

              const warmResp = await fetch(inventoryEndpoint, { signal: AbortSignal.timeout(5000), redirect: 'error' });
              results.push({ inventory_item_id: invId, variantId: vid, warm: warmResp.ok ? 'ok' : 'failed', status: warmResp.status });
            } catch (err) {
              results.push({ inventory_item_id: invId, variantId: vid, error: 'No se pudo actualizar la caché.' });
            }
          }
        } catch (err) {
          results.push({ inventory_item_id: invId, error: 'No se pudo actualizar la caché.' });
        }
      }

      return res.status(200).json({ ok: true, topic, warmed: results });
    }

    // Non-inventory topics: just acknowledge
    return res.status(200).json({ ok: true, topic });
  } catch (err) {
    console.error('Shopify inventory webhook failed.');
    return res.status(500).json({ ok: false, error: 'No se pudo actualizar la caché.' });
  }
};
