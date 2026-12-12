import { productDetailFields } from '@/lib/product-presentation';
import { checkoutAnalyticsClientId } from '@/lib/analytics';
import type { Product } from '@/data/catalog';

const storeDomain = String(import.meta.env.VITE_SHOPIFY_STORE_DOMAIN || 'marianelavieira.myshopify.com')
  .trim()
  .replace(/^https?:\/\//, '')
  .replace(/\/$/, '');
const CART_ID_STORAGE_KEY = 'marianela-cart-id';

export function getShopifyAccountLoginUrl() {
  return `https://${storeDomain}/account/login`;
}

type CatalogImage = { url: string; altText?: string | null; width?: number | null; height?: number | null };

export type ShopifyCatalogResponse = {
  products: {
    nodes: Array<{
      id: string;
      title: string;
      vendor?: string;
      handle?: string;
      updatedAt?: string;
      availableForSale?: boolean;
      seo?: Product['seo'];
      description: string;
      metafields?: Array<{
        namespace: string;
        key: string;
        value: string;
        references?: {
          nodes: Array<{
            fields?: Array<{ key: string; value: string | null }>;
          } | null>;
        };
      } | null>;
      productType: string;
      tags: string[];
      collections: { nodes: NonNullable<Product['collections']> };
      featuredImage: CatalogImage | null;
      images: { nodes: CatalogImage[] };
      priceRange: { minVariantPrice: { amount: string } };
      compareAtPriceRange: { minVariantPrice: { amount: string } };
      variants: {
        nodes: Array<{
          id: string;
          sku?: string | null;
          barcode?: string | null;
          mpn?: { value: string } | null;
          compareAtPrice?: { amount: string; currencyCode: string } | null;
          availableForSale?: boolean;
          price?: { amount: string; currencyCode: string };
          selectedOptions: Array<{ name: string; value: string }>;
          image: CatalogImage | null;
        }>;
      };
    }>;
  };
};

const knownCategories = ['Bikini', 'Traje de Baño', 'Tankini', 'Trikini', 'Kids', 'Fuera del Agua', 'Accesorios', 'Ropa Fitness'] as const;

const colorHexByName: Record<string, string> = {
  negro: '#1a1611',
  black: '#1a1611',
  blanco: '#f5f0ea',
  white: '#f5f0ea',
  beige: '#e8dfd6',
  crema: '#f0e2cf',
  cream: '#f0e2cf',
  marfil: '#f5f0e5',
  ivory: '#f5f0e5',
  rosa: '#e9b0a3',
  rosado: '#e9b0a3',
  rose: '#e9b0a3',
  'rosa choque': '#c21888',
  euforia: '#ff3f91',
  magenta: '#ed176d',
  gaia: '#b51f91',
  nude: '#d9b2a7',
  coral: '#e88978',
  rojo: '#a33b2b',
  red: '#a33b2b',
  naranja: '#d9783f',
  orange: '#d9783f',
  amarillo: '#e6b84f',
  yellow: '#e6b84f',
  azul: '#2f4a6d',
  blue: '#2f4a6d',
  celeste: '#88c4d9',
  turquesa: '#35aeb0',
  turquoise: '#35aeb0',
  sirena: '#42c7bd',
  atol: '#079fc1',
  morado: '#76547f',
  purple: '#76547f',
  lila: '#a58ac7',
  verde: '#2f725d',
  green: '#2f725d',
  oliva: '#78804a',
  olive: '#78804a',
  marron: '#704633',
  brown: '#704633',
  dorado: '#c59b4b',
  gold: '#c59b4b',
  plateado: '#aeb8bd',
  silver: '#aeb8bd',
};

const colorKeywordHex: Array<[string, string]> = [
  ['jardin', '#87956a'],
  ['romero', '#87956a'],
  ['sage', '#87956a'],
  ['lavanda', '#a58ac7'],
  ['lila', '#a58ac7'],
  ['rosa choque', '#c21888'],
  ['euforia', '#ff3f91'],
  ['magenta', '#ed176d'],
  ['violeta', '#76547f'],
  ['malva', '#a47f96'],
  ['terracota', '#b7654d'],
  ['arena', '#c9ad8c'],
  ['champagne', '#d6bd9b'],
  ['cielo', '#8bb9cf'],
  ['marino', '#263f59'],
  ['oceano', '#2e6375'],
  ['menta', '#8db9a3'],
  ['pistacho', '#b1bd78'],
  ['chocolate', '#5b392d'],
  ['caramelo', '#b98254'],
  ['vino', '#713d4b'],
  ['mostaza', '#c29a3b'],
];

const jardinRomeroPatternImage = 'https://6aa88bf09422e77b387f33c6.imgix.net/sandbox/3d0e5e1c-404a-4e07-9d46-78172638d8bd.png';

function normalizeColorName(colorName: string) {
  return colorName
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function normalizeOptionName(optionName: string) {
  return optionName
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function isSizeOption(optionName: string, value: string) {
  const normalizedName = normalizeOptionName(optionName);
  if (normalizedName === 'color' || normalizedName === 'colour') return false;
  if (['size', 'sizes', 'talla', 'tallas', 'tamano', 'tamanho'].includes(normalizedName) || normalizedName.includes('size')) {
    return true;
  }
  return /^(?:x{0,3}s|m|l|x{1,7}l|[2-7]xl)$/i.test(value.trim());
}

function swatchHex(colorName: string) {
  const normalizedName = normalizeColorName(colorName);
  const exactColor = colorHexByName[normalizedName];
  if (exactColor) return exactColor;

  const matchingColor = Object.entries(colorHexByName).find(([name]) => normalizedName.includes(name));
  if (matchingColor) return matchingColor[1];

  const matchingKeyword = colorKeywordHex.find(([keyword]) => normalizedName.includes(keyword));
  if (matchingKeyword) return matchingKeyword[1];

  const fallbackPalette = ['#8c7568', '#6f7c72', '#7a7184', '#9a7c65', '#687d89', '#8b6d73'];
  let hash = 0;
  for (let index = 0; index < normalizedName.length; index += 1) {
    hash = (hash * 31 + normalizedName.charCodeAt(index)) | 0;
  }
  return fallbackPalette[Math.abs(hash) % fallbackPalette.length];
}

const isShopifyId = (text: string) => /^gid:\/\/shopify\//i.test(text.trim());

function formatCareInstructions(
  value?: string,
  references: Array<{ fields?: Array<{ key: string; value: string | null }> } | null> = [],
) {
  const preferredFieldKeys = ['label', 'name', 'care_instruction', 'instruction', 'title', 'value'];
  const referencedInstructions = references.flatMap((reference) => {
    const fields = reference?.fields ?? [];
    const preferredField = preferredFieldKeys
      .map((key) => fields.find((field) => field.key.toLowerCase() === key)?.value?.trim())
      .find((fieldValue) => fieldValue && !isShopifyId(fieldValue));
    const readableField = fields
      .map((field) => field.value?.trim())
      .find((fieldValue) => fieldValue && !isShopifyId(fieldValue));
    const instruction = preferredField ?? readableField;
    return instruction ? [instruction] : [];
  });
  if (referencedInstructions.length > 0) return referencedInstructions.join('\n');

  if (!value || isShopifyId(value)) return undefined;

  if (value.trim().startsWith('[')) {
    try {
      const instructions: unknown = JSON.parse(value);
      if (Array.isArray(instructions) && instructions.every((instruction) => typeof instruction === 'string')) {
        const readableInstructions = instructions
          .map((instruction: string) => instruction.trim())
          .filter((instruction: string) => instruction.length > 0 && !isShopifyId(instruction));
        return readableInstructions.length > 0 ? readableInstructions.join('\n') : undefined;
      }
    } catch {
      return value;
    }
  }

  return value;
}


function getCategory(productType: string, tags: string[], collections: Array<{ handle: string; title: string }>): Product['category'] {
  const values = [productType, ...tags, ...collections.flatMap((collection) => [collection.handle, collection.title])]
    .map((value) => value.toLowerCase().replace(/-/g, ' '));
  return knownCategories.find((category) => values.some((value) => value.includes(category.toLowerCase()))) ?? 'Accesorios';
}

function getTag(category: Product['category'], tags: string[], hasCompareAtPrice: boolean): Product['tag'] {
  if (hasCompareAtPrice && category !== 'Bikini') return 'Sale';
  if (tags.some((tag) => tag.toLowerCase() === 'bestseller')) return 'Bestseller';
  if (tags.some((tag) => ['new', 'new arrival', 'novedades'].includes(tag.toLowerCase()))) return 'Novedades';
  return undefined;
}

export async function fetchShopifyProducts() {
  const response = await fetch('/api/shopify/products');
  const body = await response.text();
  let result: ShopifyCatalogResponse & { error?: string };
  try {
    result = JSON.parse(body) as ShopifyCatalogResponse & { error?: string };
  } catch {
    throw new Error(body.slice(0, 160) || `Vercel respondió con ${response.status}.`);
  }
  if (!response.ok) throw new Error(result.error || `Vercel respondió con ${response.status}.`);

  return mapShopifyCatalog(result);
}

export function mapShopifyCatalog(result: ShopifyCatalogResponse) {
  const products = result.products.nodes
    .filter((product) => product.featuredImage || product.images.nodes[0])
    .map((product): Product => {
      const variant = product.variants.nodes[0];
      const colorOf = (options: typeof variant.selectedOptions) =>
        options.find(({ name }) => ['color', 'colour'].includes(normalizeOptionName(name)))?.value;
      const imageRecords = [product.featuredImage, ...product.images.nodes, ...product.variants.nodes.map((entry) => entry.image)];
      const imageAlt = Object.fromEntries(imageRecords.flatMap((image) => image?.altText ? [[image.url, image.altText]] : []));
      const imageDimensions = Object.fromEntries(imageRecords.flatMap((image) =>
        image?.width && image.height ? [[image.url, { width: image.width, height: image.height }]] : [],
      ));
      const price = Number(product.priceRange.minVariantPrice.amount);
      const compareAtPrice = Number(product.compareAtPriceRange.minVariantPrice.amount);
      const category = getCategory(product.productType, product.tags, product.collections.nodes);
      const metadata = new Map(
        (product.metafields ?? [])
          .filter((field): field is NonNullable<typeof field> => Boolean(field))
          .map((field) => [field.key.toLowerCase(), field]),
      );
      const images = Array.from(new Set([
        product.featuredImage?.url,
        ...product.images.nodes.map((image) => image.url),
        ...product.variants.nodes.map((productVariant) => productVariant.image?.url).filter(Boolean),
      ].filter(Boolean))) as string[];

      const swatchesByColor = new Map<string, { name: string; hex: string; image?: string; patternImage?: string; variantId?: string }>();
      const sizes = Array.from(new Set(
        product.variants.nodes.flatMap((productVariant) =>
          productVariant.selectedOptions
            .filter((option) => isSizeOption(option.name, option.value))
            .map((option) => option.value),
        ),
      ));
      for (const productVariant of product.variants.nodes) {
        const color = colorOf(productVariant.selectedOptions);
        if (!color || swatchesByColor.has(color)) continue;
        const normalizedColor = normalizeColorName(color);
        swatchesByColor.set(color, {
          name: color,
          hex: swatchHex(color),
          image: productVariant.image?.url ?? undefined,
          patternImage: normalizedColor.includes('jardin') && normalizedColor.includes('romero')
            ? jardinRomeroPatternImage
            : undefined,
          variantId: productVariant.id,
        });
      }

      return {
        id: product.id.split('/').pop() ?? product.id,
        brand: product.vendor && !/^mi tienda$/i.test(product.vendor.trim()) ? product.vendor.trim() : undefined,
        collections: product.collections.nodes,
        merchant: {
          gender: metadata.get('gender')?.value,
          ageGroup: metadata.get('age_group')?.value,
          sizeSystem: metadata.get('size_system')?.value,
          sizeType: metadata.get('size_type')?.value,
        },
        handle: product.handle,
        updatedAt: product.updatedAt,
        availableForSale: product.availableForSale,
        seo: product.seo,
        imageAlt,
        imageDimensions,
        variants: product.variants.nodes.flatMap((entry) => entry.price && typeof entry.availableForSale === 'boolean' ? [{
          id: entry.id,
          sku: entry.sku,
          barcode: entry.barcode,
          mpn: entry.mpn?.value ?? (product.variants.nodes.length === 1 ? metadata.get('mpn')?.value : undefined),
          compareAtPrice: entry.compareAtPrice && entry.compareAtPrice.currencyCode === entry.price.currencyCode
            ? Number(entry.compareAtPrice.amount) : undefined,
          available: entry.availableForSale,
          price: Number(entry.price.amount),
          currency: entry.price.currencyCode,
          size: entry.selectedOptions.find(({ name, value }) => isSizeOption(name, value))?.value,
          color: colorOf(entry.selectedOptions),
          image: entry.image?.url,
        }] : []),
        name: product.title,
        category,
        collectionHandles: product.collections.nodes.map((collection) => collection.handle),
        price,
        originalPrice: compareAtPrice > price ? compareAtPrice : undefined,
        image: product.featuredImage?.url ?? product.images.nodes[0].url,
        images,
        swatches: Array.from(swatchesByColor.values()),
        sizes,
        material: metadata.get('material')?.value ?? metadata.get('materiales')?.value,
        details: Object.fromEntries(productDetailFields.flatMap(({ key }) => {
          const value = metadata.get(key)?.value.trim();
          return value && !isShopifyId(value) ? [[key, value]] : [];
        })),
        care: (() => {
          const careMetafield = metadata.get('care-instructions')
            ?? metadata.get('care')
            ?? metadata.get('cuidados')
            ?? metadata.get('cuidado');
          return formatCareInstructions(careMetafield?.value, careMetafield?.references?.nodes);
        })(),
        tag: getTag(category, product.tags, compareAtPrice > price),
        description: product.description || 'Una pieza de Marianela Vieira.',
        shopifyVariantId: variant?.id,
      };
    });

  const careByCategory = new Map<Product['category'], string>();
  for (const product of products) {
    if (product.care && !careByCategory.has(product.category)) {
      careByCategory.set(product.category, product.care);
    }
  }
  const sharedCareInstructions = products.find((product) => product.care)?.care;

  return products.map((product) => {
    if (product.care) return product;
    const categoryCare = careByCategory.get(product.category);
    const care = categoryCare ?? sharedCareInstructions;
    return care ? { ...product, care } : product;
  });
}

export async function createShopifyCheckout(items: { variantId?: string; quantity: number }[], cartId?: string | null): Promise<{ checkoutUrl: string; cartId?: string }> {
  const storedCartId = typeof window === 'undefined' ? null : window.localStorage.getItem(CART_ID_STORAGE_KEY);
  const analyticsClientId = await checkoutAnalyticsClientId();
  const response = await fetch('/api/shopify/checkout', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ items, cartId: cartId || storedCartId || undefined, analyticsClientId }),
  });
  const body = await response.text();
  let result: { checkoutUrl?: string; cartId?: string; error?: string } = {};
  try {
    result = JSON.parse(body) as { checkoutUrl?: string; cartId?: string; error?: string };
  } catch {
    throw new Error(body.slice(0, 160) || `Vercel respondió con ${response.status}.`);
  }
  if (!response.ok || !result.checkoutUrl) {
    if (response.status === 410 && typeof window !== 'undefined') {
      window.localStorage.removeItem(CART_ID_STORAGE_KEY);
      if (cartId || storedCartId) return createShopifyCheckout(items);
    }
    throw new Error(result.error || 'No se pudo abrir el checkout de Shopify.');
  }
  if (result.cartId && typeof window !== 'undefined') {
    window.localStorage.setItem(CART_ID_STORAGE_KEY, result.cartId);
  }
  return { checkoutUrl: result.checkoutUrl, cartId: result.cartId };
}
