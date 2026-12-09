import { setSecurityHeaders } from '../_lib/security.js';
import { issueWelcomeDiscount, welcomeDiscountFields } from '../_lib/newsletter-discount.js';

const SHOP_DOMAIN = String(process.env.SHOPIFY_STORE_DOMAIN || '')
  .trim().toLowerCase()
  .replace(/^https?:\/\//, '')
  .replace(/\/+$/, '');
const ADMIN_TOKEN = process.env.SHOPIFY_ADMIN_TOKEN?.trim();
const CLIENT_ID = process.env.SHOPIFY_NEWSLETTER_CLIENT_ID?.trim();
const CLIENT_SECRET = process.env.SHOPIFY_NEWSLETTER_CLIENT_SECRET?.trim();
const useClientCredentials = Boolean(CLIENT_ID && CLIENT_SECRET);
const shopDomainIsValid = /^[a-z0-9][a-z0-9-]*\.myshopify\.com$/.test(SHOP_DOMAIN);

let cachedToken;
let tokenRequest;
const NEWSLETTER_TAG = 'newsletter-web';
const EMAIL_CONSENT = {
  marketingState: 'SUBSCRIBED',
  marketingOptInLevel: 'SINGLE_OPT_IN',
};

const customerFields = `id tags defaultEmailAddress { marketingState } ${welcomeDiscountFields}`;
const findCustomerQuery = `query FindNewsletterCustomer($identifier: CustomerIdentifierInput!) {
  customerByIdentifier(identifier: $identifier) { ${customerFields} }
}`;
const createCustomerMutation = `mutation CreateNewsletterCustomer($input: CustomerInput!) {
  customerCreate(input: $input) {
    customer { ${customerFields} }
    userErrors { field }
  }
}`;
const updateConsentMutation = `mutation UpdateNewsletterConsent($input: CustomerEmailMarketingConsentUpdateInput!) {
  customerEmailMarketingConsentUpdate(input: $input) {
    customer { ${customerFields} }
    userErrors { code }
  }
}`;
const addTagMutation = `mutation TagNewsletterCustomer($id: ID!, $tags: [String!]!) {
  tagsAdd(id: $id, tags: $tags) {
    node { id }
    userErrors { field }
  }
}`;

const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000;
const RATE_LIMIT_MAX = 10;
const rateMap = new Map();

function getIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  return String(forwarded || req.socket?.remoteAddress || '').split(',')[0].trim();
}

async function fetchAdminToken() {
  const response = await fetch(`https://${SHOP_DOMAIN}/admin/oauth/access_token`, {
    method: 'POST',
    redirect: 'error',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: CLIENT_ID,
      client_secret: CLIENT_SECRET,
    }),
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) {
    throw new Error(`Shopify Admin token exchange returned HTTP ${response.status}.`);
  }
  const { access_token, expires_in } = await response.json();
  if (typeof access_token !== 'string' || !access_token || !Number.isFinite(expires_in) || expires_in <= 0) {
    throw new Error('Shopify did not return a valid Admin access token.');
  }
  cachedToken = { value: access_token, expiresAt: Date.now() + expires_in * 1000 };
  return cachedToken.value;
}

async function getAdminToken() {
  if (!useClientCredentials) return ADMIN_TOKEN;
  // Shopify client-credentials tokens expire. Share refreshes between requests on this instance.
  if (cachedToken && Date.now() < cachedToken.expiresAt - 60_000) return cachedToken.value;
  tokenRequest ??= fetchAdminToken().finally(() => { tokenRequest = undefined; });
  return tokenRequest;
}

async function shopifyRequest(query, variables) {
  const adminToken = await getAdminToken();
  const response = await fetch(`https://${SHOP_DOMAIN}/admin/api/2026-10/graphql.json`, {
    method: 'POST',
    redirect: 'error',
    headers: {
      'Content-Type': 'application/json',
      'X-Shopify-Access-Token': adminToken,
    },
    body: JSON.stringify({ query, variables }),
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) {
    if (response.status === 401 && cachedToken?.value === adminToken) cachedToken = undefined;
    throw new Error(`Shopify Admin API returned HTTP ${response.status}.`);
  }
  const result = await response.json();
  if (!result.data || result.errors?.length) {
    throw new Error('Shopify rejected the newsletter API request.');
  }
  return result.data;
}

async function findCustomer(email) {
  const data = await shopifyRequest(findCustomerQuery, { identifier: { emailAddress: email } });
  return data.customerByIdentifier;
}

async function subscribeCustomer(email) {
  let customer = await findCustomer(email);

  if (!customer) {
    const { customerCreate } = await shopifyRequest(createCustomerMutation, {
      input: { email, emailMarketingConsent: EMAIL_CONSENT },
    });
    customer = customerCreate?.customer;
    // Another request may have created this email after the initial lookup.
    if (!customer && customerCreate?.userErrors?.some(({ field }) => field?.includes('email'))) {
      customer = await findCustomer(email);
    }
    if (!customer) throw new Error('Shopify could not create the newsletter customer.');
  }

  if (customer.defaultEmailAddress?.marketingState !== 'SUBSCRIBED') {
    const { customerEmailMarketingConsentUpdate } = await shopifyRequest(updateConsentMutation, {
      input: { customerId: customer.id, emailMarketingConsent: EMAIL_CONSENT },
    });
    customer = customerEmailMarketingConsentUpdate?.customer;
    if (customerEmailMarketingConsentUpdate?.userErrors?.length ||
        customer?.defaultEmailAddress?.marketingState !== 'SUBSCRIBED') {
      throw new Error('Shopify could not confirm email marketing consent.');
    }
  }

  if (!customer.tags.includes(NEWSLETTER_TAG)) {
    const code = await issueWelcomeDiscount(shopifyRequest, customer);
    // Shopify Flow sends the welcome email when NEWSLETTER_TAG is added.
    // Include the code in the same change, after Shopify has confirmed it.
    const { tagsAdd } = await shopifyRequest(addTagMutation, {
      id: customer.id,
      tags: code ? [NEWSLETTER_TAG, code] : [NEWSLETTER_TAG],
    });
    if (!tagsAdd?.node?.id || tagsAdd.userErrors.length) {
      throw new Error('Shopify could not add the newsletter tag.');
    }
  }
}

export default async function handler(req, res) {
  setSecurityHeaders(res);
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Método no permitido.' });
  }

  const { email, consent } = req.body || {};
  const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  if (normalizedEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return res.status(400).json({ error: 'Introduce un correo válido.' });
  }
  if (consent !== true) {
    return res.status(400).json({ error: 'Confirma que deseas recibir el boletín por correo.' });
  }
  if (!shopDomainIsValid || (!useClientCredentials && !ADMIN_TOKEN)) {
    console.error('The newsletter needs a .myshopify.com shop domain and a Shopify Admin credential.');
    return res.status(503).json({ error: 'El boletín no está disponible en este momento.' });
  }

  const ip = getIp(req);
  const now = Date.now();
  const previous = rateMap.get(ip);
  const bucket = previous && now - previous.first < RATE_LIMIT_WINDOW_MS
    ? previous
    : { count: 0, first: now };

  if (bucket.count >= RATE_LIMIT_MAX) {
    return res.status(429).json({ error: 'Demasiadas solicitudes. Intenta de nuevo más tarde.' });
  }
  bucket.count += 1;
  rateMap.set(ip, bucket);

  try {
    await subscribeCustomer(normalizedEmail);
    return res.status(200).json({ subscribed: true });
  } catch (error) {
    // Never return Shopify's internal errors or log subscriber information.
    console.error('Newsletter subscription failed:', error instanceof Error ? error.message : 'Unknown error');
    return res.status(502).json({ error: 'No pudimos completar la suscripción. Intenta de nuevo.' });
  }
}
