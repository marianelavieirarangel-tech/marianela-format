import type { Product } from '@/data/catalog';

export const productDetailFields = [
  { key: 'fit', label: 'Calce', fit: true },
  { key: 'coverage', label: 'Cobertura', fit: true },
  { key: 'cups_and_support', label: 'Copas y soporte', fit: true },
  { key: 'model_size', label: 'Talla de la modelo', fit: true },
  { key: 'fabric', label: 'Tejido', fit: false },
  { key: 'lining', label: 'Forro', fit: false },
  { key: 'uv_protection', label: 'Protección UV', fit: false },
  { key: 'chlorine_resistance', label: 'Resistencia al cloro', fit: false },
  { key: 'stretch', label: 'Elasticidad y recuperación', fit: false },
  { key: 'comfort', label: 'Comodidad', fit: false },
  { key: 'craftsmanship', label: 'Diseño y confección', fit: false },
] as const;

export type ProductDetailKey = (typeof productDetailFields)[number]['key'];

const swimwear = new Set<Product['category']>(['Bikini', 'Traje de Baño', 'Tankini', 'Trikini']);

export function relatedProducts(product: Product, catalog: Product[]) {
  const collections = new Set(product.collectionHandles);
  const score = (candidate: Product) => {
    const sameCategory = candidate.category === product.category;
    const sameCollection = candidate.collectionHandles?.some((handle) => collections.has(handle));
    const complementary = (swimwear.has(product.category) && candidate.category === 'Fuera del Agua') ||
      (product.category === 'Fuera del Agua' && swimwear.has(candidate.category));
    return (sameCollection ? 4 : 0) + (sameCategory ? 2 : 0) + (complementary ? 1 : 0);
  };

  return catalog
    .filter((candidate) => candidate.id !== product.id && candidate.availableForSale === true &&
      Boolean(candidate.image) && Number.isFinite(candidate.price))
    .map((candidate) => ({ candidate, rank: score(candidate) }))
    .filter(({ rank }) => rank > 0)
    .sort((left, right) => right.rank - left.rank)
    .slice(0, 4)
    .map(({ candidate }) => candidate);
}
