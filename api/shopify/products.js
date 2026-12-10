const SHOP_DOMAIN = String(
  process.env.SHOPIFY_STORE_DOMAIN || process.env.VITE_SHOPIFY_STORE_DOMAIN || '',
)
  .trim()
  .replace(/^https?:\/\//, '')
  .replace(/\/$/, '');
const STOREFRONT_TOKEN = process.env.SHOPIFY_STOREFRONT_TOKEN || process.env.VITE_SHOPIFY_STOREFRONT_TOKEN;

const variantFragment = `fragment CatalogVariants on ProductVariantConnection {
  pageInfo { hasNextPage endCursor }
  nodes { id sku availableForSale price { amount currencyCode } selectedOptions { name value } image { url altText } }
}`;

const query = `query Catalog($after: String, $withMetafields: Boolean!) {
  products(first: 40, after: $after) {
    pageInfo { hasNextPage endCursor }
    nodes {
      id
      title
      handle
      updatedAt
      availableForSale
      seo { title description }
      description
      metafields(identifiers: [
        { namespace: "custom", key: "material" },
        { namespace: "custom", key: "materiales" },
        { namespace: "custom", key: "care" },
        { namespace: "custom", key: "cuidado" },
        { namespace: "custom", key: "cuidados" },
        { namespace: "shopify", key: "care-instructions" }
      ]) @include(if: $withMetafields) {
        namespace
        key
        value
        references(first: 20) {
          nodes {
            ... on Metaobject {
              fields { key value }
            }
          }
        }
      }
      productType
      tags
      collections(first: 20) { nodes { handle title } }
      featuredImage { url altText }
      images(first: 20) { nodes { url altText } }
      priceRange { minVariantPrice { amount } }
      compareAtPriceRange { minVariantPrice { amount } }
      variants(first: 50) { ...CatalogVariants }

    }
  }
}

${variantFragment}`;

const variantsQuery = `query CatalogVariantsPage($id: ID!, $after: String!) {
  product(id: $id) { variants(first: 100, after: $after) { ...CatalogVariants } }
}
${variantFragment}`;

let pending;
let cached;
const cacheMs = 60_000;

async function loadCatalog() {
  // Shopify's Storefront API permits tokenless reads of public product data.
  const domain = SHOP_DOMAIN || (process.env.NODE_ENV === 'development' ? 'marianelavieira.myshopify.com' : '');
  if (!/^[a-z0-9][a-z0-9-]*\.myshopify\.com$/i.test(domain)) {
    throw new Error('Falta configurar el dominio de Shopify.');
  }
  async function request(document, variables) {
    const response = await fetch(`https://${domain}/api/2025-07/graphql.json`, {
      method: 'POST',
      redirect: 'error',
      headers: {
        'Content-Type': 'application/json',
        ...(STOREFRONT_TOKEN ? { 'X-Shopify-Storefront-Access-Token': STOREFRONT_TOKEN } : {}),
      },
      body: JSON.stringify({ query: document, variables }),
      signal: AbortSignal.timeout(8000),
    });
    const result = await response.json();
    if (!response.ok || result.errors?.length || !result.data) {
      throw new Error('Shopify no devolvió el catálogo publicado.');
    }
    return result.data;
  }

  function nextCursor(page, previous) {
    if (!page?.pageInfo) throw new Error('Shopify devolvió una página de catálogo incompleta.');
    const { hasNextPage, endCursor } = page.pageInfo;
    if (!hasNextPage) return null;
    if (!endCursor || endCursor === previous) throw new Error('Shopify devolvió un cursor de catálogo incompleto.');
    return endCursor;
  }

  const nodes = [];
  let after = null;
  do {
    const { products } = await request(query, { after, withMetafields: Boolean(STOREFRONT_TOKEN) });
    after = nextCursor(products, after);
    for (const product of products.nodes) {
      let cursor = nextCursor(product.variants);
      while (cursor) {
        const { product: next } = await request(variantsQuery, { id: product.id, after: cursor });
        const page = next?.variants;
        cursor = nextCursor(page, cursor);
        product.variants.nodes.push(...page.nodes);
      }
      nodes.push(product);
    }
  } while (after);
  return { products: { nodes } };
}

export function getCatalog() {
  if (cached && Date.now() < cached.expiresAt) return Promise.resolve(cached.data);
  pending ??= loadCatalog().then((data) => {
    cached = { data, expiresAt: Date.now() + cacheMs };
    return data;
  }).finally(() => { pending = undefined; });
  return pending;
}

export default async function handler(req, res) {
  try {
    const catalog = await getCatalog();
    res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=60');
    return res.status(200).json(catalog);
  } catch (error) {
    console.error('Shopify products proxy error:', error.message);
    return res.status(502).json({ error: 'No se pudo obtener el catálogo de Shopify.' });
  }
}
