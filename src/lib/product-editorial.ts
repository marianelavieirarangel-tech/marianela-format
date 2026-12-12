import type { Product } from '@/data/catalog';
import { productDetailFields, type ProductDetailKey } from '@/lib/product-presentation';

const featureOrder = ['fabric', 'lining', 'comfort', 'stretch', 'craftsmanship', 'fit', 'coverage', 'cups_and_support'] as const satisfies readonly ProductDetailKey[];

function comparableText(value: string) {
  return value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
    .replace(/\blycra\b/g, 'licra').replace(/\bbrasilera\b/g, 'brasilena')
    .replace(/[^a-z0-9%]+/g, ' ').trim();
}

function descriptionParts(text: string) {
  return text
    .replace(/([.!?])(?=\p{Lu})/gu, '$1 ')
    .split(/(?<=[.!?])\s+|\r?\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function descriptionValue(line: string) {
  return line.replace(/^(Diseño|Material(?:es)?|Composición|Funcionalidad|Detalles):\s*/i, '');
}

export function selectProductEditorial(product: Product, showFitWithSize: boolean) {
  const material = product.material?.trim();
  const seenDetails = new Set([comparableText(material ?? '')]);
  const details = productDetailFields.flatMap((field) => {
    const value = product.details?.[field.key]?.trim();
    const comparable = comparableText(value ?? '');
    if (!value || !comparable || seenDetails.has(comparable)) return [];
    seenDetails.add(comparable);
    return [{ ...field, value }];
  });

  const fit = showFitWithSize ? details.filter((field) => field.fit).slice(0, 3) : [];
  const editorialDetails = details.filter(({ key }) => !fit.some((field) => field.key === key));
  const features = featureOrder.flatMap((key) => {
    const field = editorialDetails.find((detail) => detail.key === key);
    return field && field.value.length <= 90 ? [{ ...field, key }] : [];
  }).slice(0, 4);
  const technical = editorialDetails.filter(({ key }) => !features.some((field) => field.key === key));
  const care = [...new Set((product.care ?? '').split(/\r?\n/).map((line) => line.trim()).filter(Boolean))];

  const introDraft = product.editorial?.intro?.trim() ?? '';
  const customIntro = seenDetails.has(comparableText(introDraft)) ? '' : introDraft;
  const covered = new Set([
    ...details.map(({ value }) => comparableText(value)),
    ...descriptionParts(customIntro).map((line) => comparableText(descriptionValue(line))),
    comparableText(material ?? ''),
    'una pieza de marianela vieira',
  ]);
  const evidence = descriptionParts(product.description).filter((line) => {
    const comparable = comparableText(descriptionValue(line));
    // Skip prose that only restates a verified fabric, keeping sentences with extra facts.
    const repeatsFabric = comparableText(product.details?.fabric ?? '') === 'licra brasilena' &&
      /^(?:confeccionad[oa] en (?:exclusiva )?|acabado en )?licra brasilena(?: de alta calidad| para un ajuste impecable)?$/.test(comparable);
    if (!comparable || covered.has(comparable) || repeatsFabric) return false;
    covered.add(comparable);
    return true;
  });

  const lead = !customIntro && evidence[0] && evidence[0].length <= 225 ? evidence.shift() : undefined;
  return {
    heading: product.editorial?.heading?.trim(),
    intro: customIntro || (lead ? descriptionValue(lead) : undefined),
    description: evidence,
    material,
    care,
    fit,
    features,
    technical,
  };
}

export type ProductEditorialContent = ReturnType<typeof selectProductEditorial>;
