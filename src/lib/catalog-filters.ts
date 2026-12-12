import type { Product } from '@/data/catalog';
import { variantOriginalPrice } from '@/lib/merchant';
import { currencyRates, type CurrencyCode } from '@/lib/currency';

export type CatalogFilters = {
  sizes: string[];
  colors: string[];
  stock: 'all' | 'available' | 'unavailable';
  minPrice: string;
  maxPrice: string;
};

export const emptyCatalogFilters: CatalogFilters = {
  sizes: [], colors: [], stock: 'all', minPrice: '', maxPrice: '',
};

const optionKey = (value?: string) => value?.trim().normalize('NFC').toLocaleLowerCase('es') || '';

export function catalogFilterOptions(products: Product[], field: 'size' | 'color') {
  const options = new Map<string, string>();
  for (const product of products) {
    for (const variant of product.variants ?? []) {
      const label = variant[field]?.trim();
      if (label && !options.has(optionKey(label))) options.set(optionKey(label), label);
    }
  }
  return Array.from(options, ([key, label]) => ({ key, label }));
}

export function getCatalogCriteria(filters: CatalogFilters) {
  const minPrice = filters.minPrice === '' ? undefined : Number(filters.minPrice);
  const maxPrice = filters.maxPrice === '' ? undefined : Number(filters.maxPrice);
  const invalidPrice = [minPrice, maxPrice].some((price) => price !== undefined && (!Number.isFinite(price) || price < 0)) ||
    (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice);
  return {
    sizes: new Set(filters.sizes), colors: new Set(filters.colors), stock: filters.stock,
    minPrice, maxPrice, invalidPrice,
    active: Boolean(filters.sizes.length || filters.colors.length || filters.stock !== 'all' || minPrice !== undefined || maxPrice !== undefined),
  };
}

export type CatalogOffer = { price: number; originalPrice?: number; variantId?: string };

export function catalogMatchOffer(
  product: Product,
  criteria: ReturnType<typeof getCatalogCriteria>,
  currency: CurrencyCode,
  saleOnly = false,
): CatalogOffer | undefined {
  if (!criteria.active && !saleOnly) return { price: product.price, originalPrice: product.originalPrice };
  if (criteria.invalidPrice) return undefined;

  const variants = product.variants?.length
    ? product.variants
    : [{ price: product.price, available: product.availableForSale, compareAtPrice: product.originalPrice }];
  let lowest: CatalogOffer | undefined;
  for (const variant of variants) {
    if (criteria.sizes.size && !criteria.sizes.has(optionKey('size' in variant ? variant.size : undefined))) continue;
    if (criteria.colors.size && !criteria.colors.has(optionKey('color' in variant ? variant.color : undefined))) continue;
    if (criteria.stock !== 'all' && variant.available !== (criteria.stock === 'available')) continue;
    if (!Number.isFinite(variant.price) || variant.price < 0) continue;
    const originalPrice = 'id' in variant
      ? variantOriginalPrice(variant)
      : Number.isFinite(variant.compareAtPrice) && variant.compareAtPrice! > variant.price ? variant.compareAtPrice : undefined;
    if (saleOnly && originalPrice === undefined) continue;
    const price = Number((variant.price * currencyRates[currency]).toFixed(2));
    if ((criteria.minPrice !== undefined && price < criteria.minPrice) || (criteria.maxPrice !== undefined && price > criteria.maxPrice)) continue;
    if (!lowest || variant.price < lowest.price) {
      lowest = { price: variant.price, originalPrice, variantId: 'id' in variant ? variant.id : undefined };
    }
  }
  return lowest;
}

const unfilteredCriteria = getCatalogCriteria(emptyCatalogFilters);

export function catalogSaleOffer(product: Product) {
  return catalogMatchOffer(product, unfilteredCriteria, 'PEN', true);
}
