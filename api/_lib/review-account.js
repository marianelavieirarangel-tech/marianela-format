import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';

export const reviewOrigin = 'https://www.marianelavieira.com';
const callbackUrl = reviewOrigin + '/api/shopify/review-callback';
const loginCookie = '__Host-mv_review_login';
const accountCookie = '__Host-mv_review_account';
const shop = String(process.env.SHOPIFY_STORE_DOMAIN || 'marianelavieira.myshopify.com')
  .trim().replace(/^https?:\/\//i, '').replace(/\/$/, '').toLowerCase();
const clientId = process.env.SHOPIFY_REVIEW_ACCOUNT_CLIENT_ID?.trim();
const clientSecret = process.env.SHOPIFY_REVIEW_ACCOUNT_CLIENT_SECRET?.trim();
const cookieSecret = process.env.SHOPIFY_REVIEW_SESSION_SECRET?.trim();
const cookieKey = /^[a-f0-9]{64}$/i.test(cookieSecret || '') ? Buffer.from(cookieSecret, 'hex') : null;
const shopHostPattern = /^[a-z0-9][a-z0-9-]*\.myshopify\.com$/;
let discovery;

export const reviewAccountsReady = Boolean(clientId && cookieKey && shopHostPattern.test(shop));

function secureCookie(name, value, seconds) {
  return `${name}=${value}; Max-Age=${seconds}; Path=/; HttpOnly; Secure; SameSite=Lax`;
}

function readCookie(req, name) {
  return String(req.headers.cookie || '').split(';').map((part) => part.trim())
    .find((part) => part.startsWith(name + '='))?.slice(name.length + 1);
}

function seal(name, data) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', cookieKey, iv);
  cipher.setAAD(Buffer.from(name));
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(data), 'utf8'), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString('base64url');
}

function unseal(req, name) {
  const value = readCookie(req, name);
  if (!cookieKey || !value || value.length > 3900 || !/^[a-z0-9_-]+$/i.test(value)) return null;
  try {
    const buf = Buffer.from(value, 'base64url');
    const decipher = createDecipheriv('aes-256-gcm', cookieKey, buf.subarray(0, 12));
    decipher.setAAD(Buffer.from(name));
    decipher.setAuthTag(buf.subarray(12, 28));
    const data = JSON.parse(Buffer.concat([decipher.update(buf.subarray(28)), decipher.final()]).toString('utf8'));
    return Number.isFinite(data.exp) && data.exp > Date.now() ? data : null;
  } catch {
    return null;
  }
}

export function reviewSession(req) {
  const value = unseal(req, accountCookie)?.token;
  return typeof value === 'string' && value ? value : null;
}

export function logoutReviewAccount(res) {
  res.setHeader('Set-Cookie', secureCookie(accountCookie, '', 0));
}

export function reviewReturnPath(value) {
  return typeof value === 'string' && /^\/product\/[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(value) ? value : '/';
}

function shopifyEndpoint(value) {
  const url = new URL(value);
  if (url.protocol !== 'https:' || url.port || url.username || url.password ||
      !['shopify.com', 'accounts.shopify.com', shop].includes(url.hostname)) {
    throw new Error('Unexpected Shopify customer account endpoint');
  }
  return url;
}

async function fetchJson(url, options = {}) {
  const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(6000), ...options });
  if (!response.ok) throw new Error('Shopify customer account request failed');
  return response.json();
}

async function getDiscovery() {
  if (!reviewAccountsReady) throw new Error('Review accounts are unconfigured');
  if (discovery?.expires > Date.now()) return discovery;
  const [auth, api] = await Promise.all([
    fetchJson(`https://${shop}/.well-known/openid-configuration`),
    fetchJson(`https://${shop}/.well-known/customer-account-api`),
  ]);
  discovery = {
    authorization: shopifyEndpoint(auth.authorization_endpoint),
    token: shopifyEndpoint(auth.token_endpoint),
    graphql: shopifyEndpoint(api.graphql_api),
    expires: Date.now() + 3600_000,
  };
  return discovery;
}

export async function startReviewLogin(res, returnPath) {
  const { authorization } = await getDiscovery();
  const codeVerifier = randomBytes(32).toString('base64url');
  const state = randomBytes(32).toString('base64url');
  const url = new URL(authorization);
  url.searchParams.set('client_id', clientId);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('scope', 'openid email customer-account-api:full');
  url.searchParams.set('redirect_uri', callbackUrl);
  url.searchParams.set('state', state);
  if (!clientSecret) {
    url.searchParams.set('code_challenge', createHash('sha256').update(codeVerifier).digest('base64url'));
    url.searchParams.set('code_challenge_method', 'S256');
  }
  res.setHeader('Set-Cookie', secureCookie(loginCookie, seal(loginCookie, {
    state, codeVerifier, returnPath, exp: Date.now() + 600_000,
  }), 600));
  return url.href;
}

export async function finishReviewLogin(req, res, params) {
  const pending = unseal(req, loginCookie);
  const returnPath = reviewReturnPath(pending?.returnPath);
  const clear = secureCookie(loginCookie, '', 0);
  res.setHeader('Set-Cookie', clear);
  const code = params.get('code');
  if (!pending || !code || params.get('state') !== pending.state) return returnPath + '?resenas=acceso#resenas';

  try {
    const { token } = await getDiscovery();
    const body = new URLSearchParams({
      grant_type: 'authorization_code', client_id: clientId, code, redirect_uri: callbackUrl,
    });
    const headers = { 'Content-Type': 'application/x-www-form-urlencoded', Origin: reviewOrigin };
    if (clientSecret) {
      headers.Authorization = 'Basic ' + Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
    } else {
      body.set('code_verifier', pending.codeVerifier);
    }
    const result = await fetchJson(token, { method: 'POST', headers, body });
    if (typeof result.access_token !== 'string' || !result.access_token || result.access_token.length > 2500) {
      throw new Error('Invalid Shopify access token');
    }
    const age = Math.min(1800, Math.floor(Number(result.expires_in)) - 30);
    if (!Number.isFinite(age) || age < 1) throw new Error('Invalid Shopify token duration');
    const session = secureCookie(accountCookie, seal(accountCookie, {
      token: result.access_token, exp: Date.now() + age * 1000,
    }), age);
    res.setHeader('Set-Cookie', [clear, session]);
    return returnPath + '#resenas';
  } catch {
    return returnPath + '?resenas=acceso#resenas';
  }
}

const lineItems = `
  lineItems(first: 20, after: $itemAfter) {
    nodes { productId quantity }
    pageInfo { endCursor hasNextPage }
  }
`;
const ordersQuery = `query ReviewOrders($after: String, $itemAfter: String) {
  customer {
    id firstName
    orders(first: 10, after: $after, reverse: true) {
      nodes { id financialStatus cancelledAt ${lineItems} }
      pageInfo { endCursor hasNextPage }
    }
  }
}`;
const itemsQuery = `query ReviewOrderItems($id: ID!, $itemAfter: String) {
  order(id: $id) { ${lineItems} }
}`;

function cursorOf(connection, current) {
  const page = connection?.pageInfo;
  if (!Array.isArray(connection?.nodes) || !page) throw new Error('Incomplete Shopify order page');
  if (!page.hasNextPage) return null;
  if (!page.endCursor || page.endCursor === current) throw new Error('Invalid Shopify order cursor');
  return page.endCursor;
}

export class ReviewSessionExpired extends Error {}

export async function findReviewBuyer(token, productId) {
  const { graphql } = await getDiscovery();
  const signal = AbortSignal.timeout(12000);
  async function query(document, variables) {
    const response = await fetch(graphql, {
      method: 'POST',
      headers: { Authorization: token, 'Content-Type': 'application/json', Origin: reviewOrigin },
      redirect: 'error',
      signal,
      body: JSON.stringify({ query: document, variables }),
    });
    if (response.status === 401 || response.status === 403) throw new ReviewSessionExpired();
    const { data, errors } = await response.json();
    if (!response.ok || errors?.length || !data) throw new Error('Could not verify the Shopify order');
    return data;
  }

  const gid = 'gid://shopify/Product/' + productId;
  let after = null;
  do {
    const { customer } = await query(ordersQuery, { after, itemAfter: null });
    if (!customer?.id) throw new ReviewSessionExpired();
    for (const order of customer.orders.nodes) {
      if (order.financialStatus !== 'PAID' || order.cancelledAt) continue;
      let page = order.lineItems;
      let itemAfter = null;
      do {
        if (page.nodes.some((line) => line.productId === gid && line.quantity > 0)) {
          return { id: customer.id, name: customer.firstName?.trim().split(/\s+/)[0]?.slice(0, 40) || 'Cliente' };
        }
        itemAfter = cursorOf(page, itemAfter);
        if (itemAfter) page = (await query(itemsQuery, { id: order.id, itemAfter })).order?.lineItems;
      } while (itemAfter);
    }
    after = cursorOf(customer.orders, after);
  } while (after);
  return null;
}
