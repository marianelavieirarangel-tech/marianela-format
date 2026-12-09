import { randomBytes } from 'node:crypto';

const namespace = '$app:newsletter';
const key = 'welcome_discount_code';

export const welcomeDiscountFields = `numberOfOrders
  welcomeDiscount: metafield(namespace: "${namespace}", key: "${key}") { value }`;

const saveCodeMutation = `mutation ReserveNewsletterCode($metafields: [MetafieldsSetInput!]!) {
  metafieldsSet(metafields: $metafields) {
    metafields { value }
    userErrors { code }
  }
}`;

const readCodeQuery = `query ReadNewsletterCode($id: ID!) {
  customer(id: $id) { ${welcomeDiscountFields} }
}`;

const findSegmentQuery = `query FindNewsletterEligibility($query: String!) {
  segments(first: 5, query: $query) { nodes { id name query } }
}`;

const createSegmentMutation = `mutation CreateNewsletterEligibility($name: String!, $query: String!) {
  segmentCreate(name: $name, query: $query) {
    segment { id name query }
    userErrors { field }
  }
}`;

const discountFields = `
  ... on DiscountCodeBasic {
    status usageLimit appliesOncePerCustomer
    combinesWith { orderDiscounts productDiscounts shippingDiscounts }
    context { ... on DiscountCustomerSegments { segments { id } } }
    customerGets {
      appliesOnOneTimePurchase appliesOnSubscription
      items { ... on AllDiscountItems { allItems } }
      value { ... on DiscountPercentage { percentage } }
    }
  }
`;

const findDiscountQuery = `query FindNewsletterDiscount($code: String!) {
  codeDiscountNodeByCode(code: $code) { codeDiscount { ${discountFields} } }
}`;

const createDiscountMutation = `mutation CreateNewsletterDiscount($input: DiscountCodeBasicInput!) {
  discountCodeBasicCreate(basicCodeDiscount: $input) {
    codeDiscountNode { codeDiscount { ${discountFields} } }
    userErrors { code }
  }
}`;

async function reserveCode(shopifyRequest, customer) {
  if (customer.welcomeDiscount) return customer.welcomeDiscount.value;

  const value = `MV10-${randomBytes(12).toString('hex').toUpperCase()}`;
  // Set only if absent, so concurrent signups reserve the same single code.
  const { metafieldsSet } = await shopifyRequest(saveCodeMutation, {
    metafields: [{ ownerId: customer.id, namespace, key, type: 'single_line_text_field', value, compareDigest: null }],
  });
  const saved = metafieldsSet?.metafields?.[0]?.value;
  if (saved && !metafieldsSet.userErrors.length) return saved;

  const latest = await shopifyRequest(readCodeQuery, { id: customer.id });
  return latest.customer?.welcomeDiscount?.value;
}

async function ensureSegment(shopifyRequest, code) {
  const name = `Boletín ${code}`;
  const query = `customer_tags CONTAINS '${code}' AND number_of_orders = 0`;

  async function findExisting() {
    const { segments } = await shopifyRequest(findSegmentQuery, { query: `name:"${name}"` });
    return segments.nodes.find((segment) => segment.name === name);
  }

  let segment = await findExisting();
  if (!segment) {
    const { segmentCreate } = await shopifyRequest(createSegmentMutation, { name, query });
    segment = segmentCreate?.segment ?? await findExisting();
  }
  if (!segment?.id || segment.query !== query) {
    throw new Error('Shopify could not confirm first-purchase newsletter eligibility.');
  }
  return segment.id;
}

async function ensureDiscount(shopifyRequest, code, segmentId) {
  async function findExisting() {
    const data = await shopifyRequest(findDiscountQuery, { code });
    return data.codeDiscountNodeByCode?.codeDiscount;
  }

  let discount = await findExisting();
  if (!discount) {
    const { discountCodeBasicCreate } = await shopifyRequest(createDiscountMutation, {
      input: {
        title: `Bienvenida al boletín · ${code}`,
        code,
        context: { customerSegments: { add: [segmentId] } },
        customerGets: {
          value: { percentage: 0.1 },
          items: { all: true },
          appliesOnOneTimePurchase: true,
          appliesOnSubscription: false,
        },
        combinesWith: { productDiscounts: false, orderDiscounts: false, shippingDiscounts: false },
        usageLimit: 1,
        appliesOncePerCustomer: true,
        startsAt: new Date(Date.now() - 60_000).toISOString(),
      },
    });
    discount = discountCodeBasicCreate?.codeDiscountNode?.codeDiscount ?? await findExisting();
  }

  const segments = discount?.context?.segments;
  const gets = discount?.customerGets;
  if (discount?.status !== 'ACTIVE' || discount.usageLimit !== 1 || !discount.appliesOncePerCustomer ||
      discount.combinesWith.orderDiscounts || discount.combinesWith.productDiscounts || discount.combinesWith.shippingDiscounts ||
      segments?.length !== 1 || segments[0].id !== segmentId || gets?.value?.percentage !== 0.1 ||
      gets.items?.allItems !== true || !gets.appliesOnOneTimePurchase || gets.appliesOnSubscription) {
    throw new Error('Shopify could not confirm the newsletter discount rules.');
  }
}

export async function issueWelcomeDiscount(shopifyRequest, customer) {
  if (String(customer.numberOfOrders) !== '0') return null;

  const code = await reserveCode(shopifyRequest, customer);
  if (typeof code !== 'string' || !/^MV10-[0-9A-F]{24}$/.test(code)) {
    throw new Error('Shopify could not reserve a newsletter code.');
  }
  const segmentId = await ensureSegment(shopifyRequest, code);
  await ensureDiscount(shopifyRequest, code, segmentId);
  return code;
}
