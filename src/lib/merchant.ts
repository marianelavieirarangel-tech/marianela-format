import type { Product } from '@/data/catalog';

export type OfferVariant = NonNullable<Product['variants']>[number];

export function variantOriginalPrice(variant?: OfferVariant) {
  return variant && Number.isFinite(variant.compareAtPrice) && variant.compareAtPrice! > variant.price
    ? variant.compareAtPrice
    : undefined;
}

export function validGtin(raw?: string | null) {
  const digits = raw?.trim();
  if (!digits || !/^(?:\d{8}|\d{12,14})$/.test(digits) || /^0+$/.test(digits)) return undefined;
  const sum = [...digits.slice(0, -1)].reverse().reduce((total, digit, i) => total + Number(digit) * (i % 2 ? 1 : 3), 0);
  return (10 - sum % 10) % 10 === Number(digits.slice(-1)) ? digits : undefined;
}

export function variantIdentifiers(variant: OfferVariant) {
  return { gtin: validGtin(variant.barcode), mpn: variant.mpn?.trim() || undefined };
}

function allowed(value: string | undefined, values: string[]) {
  return values.find((entry) => entry.toLowerCase() === value?.trim().toLowerCase());
}

function googleProductCategory(product: Product) {
  if (['Bikini', 'Traje de Baño', 'Tankini', 'Trikini'].includes(product.category)) return '211';
  if (product.category === 'Fuera del Agua' && /^(vestido|dress)\b/i.test(product.name)) return '2271';
  return undefined;
}

export function merchantAttributes(product: Product) {
  const data = product.merchant;
  return {
    gender: allowed(data?.gender, ['female', 'male', 'unisex']),
    age_group: allowed(data?.ageGroup, ['newborn', 'infant', 'toddler', 'kids', 'adult']),
    size_system: allowed(data?.sizeSystem, ['AU', 'BR', 'CN', 'DE', 'EU', 'FR', 'IT', 'JP', 'MEX', 'UK', 'US']),
    size_type: allowed(data?.sizeType, ['regular', 'petite', 'maternity', 'big', 'tall', 'plus']),
    google_product_category: googleProductCategory(product),
    material: product.material?.trim().slice(0, 200) || undefined,
  };
}
