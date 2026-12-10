const SHOP_DOMAIN = String(process.env.SHOPIFY_STORE_DOMAIN || '')
  .trim()
  .replace(/^https?:\/\//, '')
  .replace(/\/$/, '');
const STOREFRONT_TOKEN = process.env.SHOPIFY_STOREFRONT_TOKEN;

const analyticsKey = 'mv_analytics_client_id';

const createCartMutation = `mutation CreateCart($lines: [CartLineInput!]!, $attributes: [AttributeInput!]) {
  cartCreate(input: { lines: $lines, attributes: $attributes }) {
    cart { id checkoutUrl }
    userErrors { field message }
  }
}`;

const cartQuery = `query GetCart($cartId: ID!) {
  cart(id: $cartId) {
    id
    checkoutUrl
    attributes { key value }
    lines(first: 250) {
      nodes { id quantity merchandise { ... on ProductVariant { id } } }
    }
  }
}`;

const updateAttributesMutation = `mutation UpdateAnalyticsAttribute($cartId: ID!, $attributes: [AttributeInput!]!) {
  cartAttributesUpdate(cartId: $cartId, attributes: $attributes) { userErrors { message } }
}`;

const updateLinesMutation = `mutation UpdateLines($cartId: ID!, $lines: [CartLineUpdateInput!]!) {
  cartLinesUpdate(cartId: $cartId, lines: $lines) { userErrors { message } }
}`;

const addLinesMutation = `mutation AddLines($cartId: ID!, $lines: [CartLineInput!]!) {
  cartLinesAdd(cartId: $cartId, lines: $lines) { userErrors { message } }
}`;

const removeLinesMutation = `mutation RemoveLines($cartId: ID!, $lineIds: [ID!]!) {
  cartLinesRemove(cartId: $cartId, lineIds: $lineIds) { userErrors { message } }
}`;

async function shopifyRequest(query, variables) {
  const response = await fetch(`https://${SHOP_DOMAIN}/api/2025-07/graphql.json`, {
    method: 'POST',
    redirect: 'error',
    signal: AbortSignal.timeout(8000),
    headers: {
      'Content-Type': 'application/json',
      'X-Shopify-Storefront-Access-Token': STOREFRONT_TOKEN,
    },
    body: JSON.stringify({ query, variables }),
  });
  return { response, result: await response.json() };
}

async function syncCartLines(query, variables, field) {
  const { response, result } = await shopifyRequest(query, variables);
  const data = result.data?.[field];
  if (!response.ok || result.errors?.length || !data || data.userErrors?.length) {
    throw new Error('Shopify could not update cart lines');
  }
}

import { setSecurityHeaders } from '../_lib/security.js';

export default async function handler(req, res) {
  setSecurityHeaders(res);
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método no permitido.' });
  }

  if (!/^[a-z0-9][a-z0-9-]*\.myshopify\.com$/i.test(SHOP_DOMAIN) || !STOREFRONT_TOKEN) {
    return res.status(500).json({ error: 'Faltan las variables de Shopify en Vercel.' });
  }

  const items = Array.isArray(req.body?.items) ? req.body.items : [];
  const submittedCartId = req.body?.cartId;
  const cartId = typeof submittedCartId === 'string' && submittedCartId.length <= 512 && submittedCartId.startsWith('gid://shopify/Cart/')
    ? submittedCartId : null;
  const submittedClientId = req.body?.analyticsClientId;
  const analyticsClientId = typeof submittedClientId === 'string' && /^\d{1,12}\.\d{1,12}$/.test(submittedClientId) ? submittedClientId : '';
  if (!items.length || items.length > 250 || items.some((item) =>
    typeof item?.variantId !== 'string' || !/^gid:\/\/shopify\/ProductVariant\/\d{1,20}$/.test(item.variantId) ||
    !Number.isSafeInteger(item.quantity) || item.quantity < 1 || item.quantity > 2147483647)) {
    return res.status(400).json({ error: 'Debes enviar items con variantId y quantity válidos.' });
  }

  try {
    const lines = items.map(({ variantId, quantity }) => ({ merchandiseId: variantId, quantity }));
    let activeCartId = cartId;
    let checkoutUrl;

    if (activeCartId) {
      const existingCartResponse = await shopifyRequest(cartQuery, { cartId: activeCartId });
      const existingCart = existingCartResponse.result.data?.cart;
      if (!existingCartResponse.response.ok || existingCartResponse.result.errors?.length || !existingCart) {
        return res.status(410).json({ error: 'El carrito de Shopify ya no está disponible.' });
      }

      const existingByVariant = new Map(
        existingCart.lines.nodes
          .filter((line) => line.merchandise?.id)
          .map((line) => [line.merchandise.id, line]),
      );
      const updates = [];
      const additions = [];
      for (const line of lines) {
        const existing = existingByVariant.get(line.merchandiseId);
        if (existing) {
          updates.push({ id: existing.id, quantity: line.quantity });
          existingByVariant.delete(line.merchandiseId);
        } else {
          additions.push(line);
        }
      }
      if (updates.length) await syncCartLines(updateLinesMutation, { cartId: activeCartId, lines: updates }, 'cartLinesUpdate');
      if (additions.length) await syncCartLines(addLinesMutation, { cartId: activeCartId, lines: additions }, 'cartLinesAdd');
      if (existingByVariant.size) {
        await syncCartLines(removeLinesMutation, {
          cartId: activeCartId,
          lineIds: [...existingByVariant.values()].map((line) => line.id),
        }, 'cartLinesRemove');
      }
      const attributes = existingCart.attributes ?? [];
      const previousClientId = attributes.find(({ key }) => key === analyticsKey)?.value || '';
      if (previousClientId !== analyticsClientId) {
        const next = [...attributes.filter(({ key }) => key !== analyticsKey), { key: analyticsKey, value: analyticsClientId }];
        const updated = await shopifyRequest(updateAttributesMutation, { cartId: activeCartId, attributes: next }).catch(() => null);
        // A stale identifier after consent withdrawal must not reach the next order.
        const result = updated?.result.data?.cartAttributesUpdate;
        if ((!updated?.response.ok || updated.result.errors?.length || !result || result.userErrors.length) && previousClientId) {
          return res.status(410).json({ error: 'Por favor, vuelve a intentar abrir un carrito nuevo.' });
        }
      }
      checkoutUrl = existingCart.checkoutUrl;
    } else {
      const created = await shopifyRequest(createCartMutation, { lines, attributes: analyticsClientId ? [{ key: analyticsKey, value: analyticsClientId }] : undefined });
      const userErrors = created.result.data?.cartCreate?.userErrors || [];
      const createdCart = created.result.data?.cart;
      activeCartId = createdCart?.id;
      checkoutUrl = createdCart?.checkoutUrl;

      if (!created.response.ok || created.result.errors?.length || userErrors.length) {
        return res.status(502).json({ error: 'No se pudo crear el carrito de Shopify. Revisa la disponibilidad y vuelve a intentarlo.' });
      }
    }

    if (!checkoutUrl) {
      // Fallback: construct a storefront cart URL using numeric variant IDs if possible
      try {
        const pairs = lines
          .map((l) => {
            // merchandiseId may be a gid like gid://shopify/ProductVariant/123456789
            const m = String(l.merchandiseId || '');
            const match = m.match(/\/(\d+)$/);
            if (match) return `${match[1]}:${l.quantity}`;
            return null;
          })
          .filter(Boolean)
          .join(',');
        if (pairs) {
          const cartUrl = new URL(`https://${SHOP_DOMAIN}/cart/${pairs}`);
          if (analyticsClientId) cartUrl.searchParams.set(`attributes[${analyticsKey}]`, analyticsClientId);
          return res.status(200).json({ checkoutUrl: cartUrl.toString(), cartId: activeCartId });
        }
      } catch (e) {
        console.warn('Fallback cart URL build failed', e);
      }
      return res.status(502).json({ error: 'Shopify no devolvió checkoutUrl.' });
    }
    return res.status(200).json({ checkoutUrl, cartId: activeCartId });
  } catch {
    console.error('Shopify checkout request failed.');
    return res.status(502).json({ error: 'No se pudo preparar el checkout. Revisa la disponibilidad y vuelve a intentarlo.' });
  }
}
