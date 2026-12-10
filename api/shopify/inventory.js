// This endpoint supports the Shopify inventory webhook's cache refresh.
const domain = String(process.env.SHOPIFY_STORE_DOMAIN || '').trim().replace(/^https?:\/\//i, '').replace(/\/$/, '');
const token = process.env.SHOPIFY_ADMIN_TOKEN;

async function shopify(path) {
  return fetch(`https://${domain}/admin/api/2026-07/${path}`, {
    headers: { 'X-Shopify-Access-Token': token },
    redirect: 'error',
    signal: AbortSignal.timeout(5000),
  });
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).end();
  }

  const params = new URL(req.url, 'https://www.marianelavieira.com').searchParams;
  const id = params.get('variantId') || /^gid:\/\/shopify\/ProductVariant\/(\d{1,20})$/.exec(params.get('variantGid') || '')?.[1];
  if (!id || !/^\d{1,20}$/.test(id)) return res.status(400).json({ error: 'Variante inválida.' });

  if (!/^[a-z0-9][a-z0-9-]*\.myshopify\.com$/i.test(domain) || !token) {
    return res.status(503).json({ error: 'Inventario temporalmente no disponible.' });
  }

  try {
    const variantResponse = await shopify(`variants/${id}.json`);
    if (variantResponse.status === 404) return res.status(404).json({ error: 'Variante no encontrada.' });
    if (!variantResponse.ok) throw new Error('Variant request failed');
    const { variant } = await variantResponse.json();
    const inventoryItemId = variant?.inventory_item_id;
    if (!/^\d{1,20}$/.test(String(inventoryItemId))) throw new Error('Inventory item is missing');

    const levelsResponse = await shopify(`inventory_levels.json?inventory_item_ids=${inventoryItemId}`);
    if (!levelsResponse.ok) throw new Error('Inventory levels request failed');
    const { inventory_levels = [] } = await levelsResponse.json();

    res.setHeader('Cache-Control', 's-maxage=30');
    return res.status(200).json({ ok: true, variantId: id, inventoryItemId, inventory_levels });
  } catch {
    console.error('Shopify inventory request failed.');
    return res.status(502).json({ error: 'No se pudo consultar el inventario.' });
  }
}
