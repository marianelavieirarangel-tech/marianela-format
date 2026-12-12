const SHOP_DOMAIN = String(
  process.env.SHOPIFY_STORE_DOMAIN || process.env.VITE_SHOPIFY_STORE_DOMAIN || '',
)
  .trim()
  .replace(/^https?:\/\//, '')
  .replace(/\/$/, '');
const STOREFRONT_TOKEN = process.env.SHOPIFY_STOREFRONT_TOKEN || process.env.VITE_SHOPIFY_STOREFRONT_TOKEN;

const variantFragment = `fragment CatalogVariants on ProductVariantConnection {
  pageInfo { hasNextPage endCursor }
  nodes {
    id sku barcode availableForSale
    price { amount currencyCode }
    compareAtPrice { amount currencyCode }
    selectedOptions { name value }
    image { url altText width height }
    mpn: metafield(namespace: "custom", key: "mpn") @include(if: $withMetafields) { value }
  }
}`;

const query = `query Catalog($after: String, $withMetafields: Boolean!) {
  products(first: 40, after: $after) {
    pageInfo { hasNextPage endCursor }
    nodes {
      id
      title
      vendor
      handle
      updatedAt
      availableForSale
      seo { title description }
      description
      metafields(identifiers: [
        { namespace: "custom", key: "material" },
        { namespace: "custom", key: "materiales" },
        { namespace: "custom", key: "gender" },
        { namespace: "custom", key: "age_group" },
        { namespace: "custom", key: "size_system" },
        { namespace: "custom", key: "size_type" },
        { namespace: "custom", key: "mpn" },
        { namespace: "custom", key: "care" },
        { namespace: "custom", key: "cuidado" },
        { namespace: "custom", key: "cuidados" },
        { namespace: "shopify", key: "care-instructions" },
        { namespace: "custom", key: "fit" },
        { namespace: "custom", key: "coverage" },
        { namespace: "custom", key: "cups_and_support" },
        { namespace: "custom", key: "model_size" },
        { namespace: "custom", key: "fabric" },
        { namespace: "custom", key: "lining" },
        { namespace: "custom", key: "uv_protection" },
        { namespace: "custom", key: "chlorine_resistance" },
        { namespace: "custom", key: "stretch" },
        { namespace: "custom", key: "comfort" },
        { namespace: "custom", key: "craftsmanship" },
        { namespace: "custom", key: "editorial_heading" },
        { namespace: "custom", key: "editorial_intro" }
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
      collections(first: 20) { nodes { handle title description seo { title description } } }
      featuredImage { url altText width height }
      images(first: 20) { nodes { url altText width height } }
      priceRange { minVariantPrice { amount } }
      compareAtPriceRange { minVariantPrice { amount } }
      variants(first: 50) { ...CatalogVariants }

    }
  }
}

${variantFragment}`;

const variantsQuery = `query CatalogVariantsPage($id: ID!, $after: String!, $withMetafields: Boolean!) {
  product(id: $id) { variants(first: 100, after: $after) { ...CatalogVariants } }
}
${variantFragment}`;

let pending;
let cached;
const cacheMs = 60_000;

async function request(document, variables) {
  // Shopify's Storefront API permits tokenless reads of public product data.
  const domain = SHOP_DOMAIN || 'marianelavieira.myshopify.com';
  if (!/^[a-z0-9][a-z0-9-]*\.myshopify\.com$/i.test(domain)) {
    throw new Error('Falta configurar el dominio de Shopify.');
}
  const response = await fetch(`https://${domain}/api/2026-07/graphql.json`, {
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


async function loadCatalog() {
  const nodes = [];
  let after = null;
  do {
    const { products } = await request(query, { after, withMetafields: Boolean(STOREFRONT_TOKEN) });
    after = nextCursor(products, after);
    for (const product of products.nodes) {
      let cursor = nextCursor(product.variants);
      while (cursor) {
        const { product: next } = await request(variantsQuery, { id: product.id, after: cursor, withMetafields: Boolean(STOREFRONT_TOKEN) });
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

const redirectQuery = `query CatalogRedirects($after: String) {
  urlRedirects(first: 250, after: $after) {
    pageInfo { hasNextPage endCursor }
    nodes { path target }
  }
}`;

let redirectCache;
let pendingRedirects;

async function loadRedirects() {
  const redirects = new Map();
  let after = null;
  do {
    const { urlRedirects } = await request(redirectQuery, { after });
    after = nextCursor(urlRedirects, after);
    for (const { path, target } of urlRedirects.nodes) redirects.set(path, target);
  } while (after);
  redirectCache = { data: redirects, expiresAt: Date.now() + 5 * cacheMs };
  return redirects;
}

export function getRedirects() {
  if (redirectCache && Date.now() < redirectCache.expiresAt) return Promise.resolve(redirectCache.data);
  pendingRedirects ??= loadRedirects().finally(() => { pendingRedirects = undefined; });
  return pendingRedirects;
}
