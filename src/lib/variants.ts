import type { Product } from '@/data/catalog';

const normalize = (value = '') => value.trim().toLocaleLowerCase('es');

export function selectVariant(product: Product, size: string, color: string) {
  return product.variants?.find((variant) =>
    variant.available &&
    (!variant.size || normalize(variant.size) === normalize(size)) &&
    (!variant.color || normalize(variant.color) === normalize(color)),
  );
}

export function checkoutVariant(product: Product, size: string, color: string) {
  return product.variants?.length ? selectVariant(product, size, color)?.id : product.shopifyVariantId;
}
