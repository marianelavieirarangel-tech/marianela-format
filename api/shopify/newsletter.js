import { setSecurityHeaders } from '../_lib/security.js';

const SHOP_DOMAIN = String(process.env.SHOPIFY_STORE_DOMAIN || '')
  .trim()
  .replace(/^https?:\/\//, '')
  .replace(/\/$/, '');
const ADMIN_TOKEN = process.env.SHOPIFY_ADMIN_TOKEN;
const NEWSLETTER_TAG = 'newsletter-web';
const EMAIL_CONSENT = {
  marketingState: 'SUBSCRIBED',
  marketingOptInLevel: 'SINGLE_OPT_IN',
};

const customerFields = 'id tags defaultEmailAddress { marketingState }';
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

async function shopifyRequest(query, variables) {
  const response = await fetch(`https://${SHOP_DOMAIN}/admin/api/2026-10/graphql.json`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Shopify-Access-Token': ADMIN_TOKEN,
    },
    body: JSON.stringify({ query, variables }),
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) {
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
    const { tagsAdd } = await shopifyRequest(addTagMutation, {
      id: customer.id,
      tags: [NEWSLETTER_TAG],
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
  if (!SHOP_DOMAIN || !ADMIN_TOKEN) {
    console.error('Newsletter Shopify Admin API configuration is missing.');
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
