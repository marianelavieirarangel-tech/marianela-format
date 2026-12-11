import { createHash } from 'node:crypto';
import { reviewAccountsReady } from './review-account.js';

const reviewType = '$app:mv-product-review';
export const reviewProductId = (value) => typeof value === 'string' && /^[1-9]\d{0,19}$/.test(value) ? value : null;

const shop = String(process.env.SHOPIFY_STORE_DOMAIN || 'marianelavieira.myshopify.com')
  .trim().replace(/^https?:\/\//i, '').replace(/\/$/, '').toLowerCase();
const staticToken = process.env.SHOPIFY_REVIEWS_ADMIN_TOKEN?.trim();
const clientId = process.env.SHOPIFY_REVIEWS_CLIENT_ID?.trim();
const clientSecret = process.env.SHOPIFY_REVIEWS_CLIENT_SECRET?.trim();
let adminToken;
let pendingToken;

export const reviewsReady = Boolean(reviewAccountsReady && (staticToken || (clientId && clientSecret)));

async function getAdminToken() {
  if (staticToken) return staticToken;
  if (adminToken?.expires > Date.now()) return adminToken.value;
  pendingToken ??= (async () => {
    const response = await fetch(`https://${shop}/admin/oauth/access_token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'client_credentials', client_id: clientId, client_secret: clientSecret,
      }),
      redirect: 'error',
      signal: AbortSignal.timeout(6000),
    });
    if (!response.ok) throw new Error('Shopify review app could not authenticate');
    const data = await response.json();
    const age = Number(data.expires_in);
    if (typeof data.access_token !== 'string' || !data.access_token || !Number.isFinite(age) || age <= 30) {
      throw new Error('Shopify review app returned an invalid token');
    }
    adminToken = { value: data.access_token, expires: Date.now() + (age - 30) * 1000 };
    return adminToken.value;
  })().finally(() => { pendingToken = undefined; });
  return pendingToken;
}

async function reviewQuery(query, variables) {
  const response = await fetch(`https://${shop}/admin/api/2026-10/graphql.json`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Shopify-Access-Token': await getAdminToken() },
    body: JSON.stringify({ query, variables }),
    redirect: 'error',
    signal: AbortSignal.timeout(7000),
  });
  if (!response.ok) throw new Error('Shopify review storage request failed');
  const result = await response.json();
  if (result.errors?.length || !result.data) throw new Error('Shopify review storage rejected the request');
  return result.data;
}

const listQuery = `query PublicProductReviews($type: String!, $query: String!, $after: String) {
  metaobjects(type: $type, query: $query, first: 30, after: $after, sortKey: "id", reverse: true) {
    nodes {
      id createdAt fields { key value }
      capabilities { publishable { status } }
    }
    pageInfo { endCursor hasNextPage }
  }
}`;

export async function listProductReviews(product) {
  const reviews = [];
  let after = null;
  do {
    const { metaobjects } = await reviewQuery(listQuery, { type: reviewType, query: `fields.product_id:${product}`, after });
    for (const review of metaobjects.nodes) {
      const data = new Map(review.fields.map((field) => [field.key, field.value]));
      const rating = Number(data.get('rating'));
      const body = data.get('body');
      if (review.capabilities?.publishable?.status !== 'ACTIVE' || data.get('product_id') !== product ||
          !Number.isInteger(rating) || rating < 1 || rating > 5 || !body ||
          !Number.isFinite(Date.parse(review.createdAt))) continue;
      reviews.push({ id: review.id, date: review.createdAt, author: data.get('author') || 'Cliente', rating, body });
      if (reviews.length === 30) return reviews;
    }
    const page = metaobjects.pageInfo;
    if (page.hasNextPage && (!page.endCursor || page.endCursor === after)) throw new Error('Invalid Shopify review cursor');
    after = page.hasNextPage ? page.endCursor : null;
  } while (after);
  return reviews;
}

const createQuery = `mutation SubmitProductReview($review: MetaobjectCreateInput!) {
  metaobjectCreate(metaobject: $review) {
    metaobject { id }
    userErrors { code }
  }
}`;

export async function createProductReview(product, buyer, rating, body) {
  const handle = 'review-' + createHash('sha256').update(`${buyer.id}:${product}`).digest('hex');
  const { metaobjectCreate: result } = await reviewQuery(createQuery, {
    review: {
      type: reviewType,
      handle,
      capabilities: { publishable: { status: 'DRAFT' } },
      fields: [
        { key: 'product_id', value: product },
        { key: 'author', value: buyer.name },
        { key: 'rating', value: String(rating) },
        { key: 'body', value: body },
      ],
    },
  });
  if (result?.metaobject?.id && !result.userErrors.length) return true;
  if (result?.userErrors?.some(({ code }) => code === 'TAKEN')) return false;
  throw new Error('Shopify could not create a draft review');
}

const definitionQuery = `query ProductReviewDefinition($type: String!) {
  metaobjectDefinitionByType(type: $type) { id }
}`;
const createDefinitionQuery = `mutation CreateProductReviewDefinition($definition: MetaobjectDefinitionCreateInput!) {
  metaobjectDefinitionCreate(definition: $definition) {
    metaobjectDefinition { id }
    userErrors { code }
  }
}`;

export async function prepareProductReviewStorage() {
  if (!/^[a-z0-9][a-z0-9-]*\.myshopify\.com$/.test(shop) || !(staticToken || (clientId && clientSecret))) {
    throw new Error('Configure the Shopify review app credentials first');
  }
  const current = await reviewQuery(definitionQuery, { type: reviewType });
  if (current.metaobjectDefinitionByType?.id) return 'exists';

  const { metaobjectDefinitionCreate: result } = await reviewQuery(createDefinitionQuery, {
    definition: {
      type: reviewType,
      name: 'Reseña de compra verificada',
      displayNameKey: 'author',
      access: { admin: 'MERCHANT_READ_WRITE', storefront: 'NONE' },
      capabilities: { publishable: { enabled: true } },
      fieldDefinitions: [
        { key: 'product_id', name: 'ID de producto', type: 'single_line_text_field', required: true, capabilities: { adminFilterable: { enabled: true } } },
        { key: 'author', name: 'Primer nombre', type: 'single_line_text_field', required: true },
        { key: 'rating', name: 'Estrellas', type: 'number_integer', required: true },
        { key: 'body', name: 'Reseña', type: 'multi_line_text_field', required: true },
      ],
    },
  });
  if (result?.metaobjectDefinition?.id && !result.userErrors.length) return 'created';
  throw new Error('Shopify rejected the review definition: ' + (result?.userErrors?.map(({ code }) => code).join(', ') || 'unknown'));
}
