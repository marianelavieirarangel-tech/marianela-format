import { createHmac, timingSafeEqual } from 'node:crypto';
import { readFileSync } from 'node:fs';

const analyticsConfig = JSON.parse(readFileSync(new URL('../_lib/analytics-config.json', import.meta.url), 'utf8'));

const clientKey = 'mv_analytics_client_id';
const maxBodySize = 2 * 1024 * 1024;

export function paidOrderEvent(order) {
  if (order?.financial_status !== 'paid' || order.test === true || order.cancelled_at) return null;
  const transactionId = String(order.admin_graphql_api_id?.split('/').pop() || order.id || '');
  const clientId = Array.isArray(order.note_attributes)
    ? order.note_attributes.find(({ name }) => name === clientKey)?.value
    : null;
  const currency = order.currency;
  if (!/^\d+$/.test(transactionId) || typeof clientId !== 'string' || !/^\d{1,12}\.\d{1,12}$/.test(clientId) ||
      typeof currency !== 'string' || !/^[A-Z]{3}$/.test(currency)) return null;

  const items = (Array.isArray(order.line_items) ? order.line_items : []).flatMap((line) => {
    const quantity = Number(line.quantity);
    const price = Number(line.price);
    const itemId = line.variant_id || line.product_id;
    if (!itemId || !Number.isInteger(quantity) || quantity <= 0 || !Number.isFinite(price) || price < 0) return [];
    // Product IDs suffice for reporting. Line properties can contain personal information.
    return [{ item_id: String(itemId), quantity, price }];
  });
  const value = Number(order.subtotal_price);
  if (!items.length || !Number.isFinite(value) || value < 0) return null;
  return {
    client_id: clientId,
    consent: { ad_user_data: 'DENIED', ad_personalization: 'DENIED' },
    events: [{ name: 'purchase', params: { transaction_id: transactionId, currency, value, items } }],
  };
}

export default async function handler(req, res) {
  function end(status) {
    res.statusCode = status;
    return res.end();
  }
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return end(405);
  const secret = process.env.SHOPIFY_ANALYTICS_WEBHOOK_SECRET;
  const measurementOverride = process.env.VITE_GA4_MEASUREMENT_ID?.trim();
  const measurement = measurementOverride || (process.env.VERCEL_ENV === 'production' ? analyticsConfig.measurementId : '');
  const googleSecret = process.env.GA4_MEASUREMENT_PROTOCOL_SECRET;
  if (!secret || !googleSecret || !/^G-[A-Z0-9]+$/.test(measurement || '')) return end(503);
  const supplied = req.headers['x-shopify-hmac-sha256'];
  if (req.headers['x-shopify-topic'] !== 'orders/paid' || typeof supplied !== 'string') return end(401);

  try {
    // Shopify signs the exact bytes on the wire.
    const chunks = [];
    let size = 0;
    for await (const part of req) {
      const chunk = Buffer.from(part);
      size += chunk.length;
      if (size > maxBodySize) return end(413);
      chunks.push(chunk);
    }
    const body = Buffer.concat(chunks);
    const expected = createHmac('sha256', secret).update(body).digest('base64');
    if (Buffer.byteLength(supplied, 'utf8') !== expected.length || !timingSafeEqual(Buffer.from(supplied), Buffer.from(expected))) {
      return end(401);
    }
    let order;
    try { order = JSON.parse(body.toString('utf8')); } catch { return end(400); }
    const event = paidOrderEvent(order);
    if (!event) return end(204);

    const url = new URL('https://www.google-analytics.com/mp/collect');
    url.searchParams.set('measurement_id', measurement);
    url.searchParams.set('api_secret', googleSecret);
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(event),
      signal: AbortSignal.timeout(3500),
      redirect: 'error',
    });
    // A retry sends the same transaction_id and client_id for GA4 deduplication.
    return end(response.ok ? 204 : 502);
  } catch {
    console.error('Shopify paid-order analytics could not be delivered.');
    return end(502);
  }
}
