import type { ProductDetailKey } from '@/lib/product-presentation';

export type Product = {
  id: string;
  brand?: string;
  merchant?: { gender?: string; ageGroup?: string; sizeSystem?: string; sizeType?: string };
  collections?: { handle: string; title: string; description?: string; seo?: Product['seo'] }[];
  imageDimensions?: Record<string, { width: number; height: number }>;
  handle?: string;
  updatedAt?: string;
  seo?: { title?: string | null; description?: string | null };
  availableForSale?: boolean;
  imageAlt?: Record<string, string>;
  variants?: {
    id: string;
    sku?: string | null;
    barcode?: string | null;
    mpn?: string;
    compareAtPrice?: number;
    available: boolean;
    price: number;
    currency: string;
    size?: string;
    color?: string;
    image?: string;
  }[];
  name: string;
  category: 'Bikini' | 'Traje de Baño' | 'Tankini' | 'Trikini' | 'Kids' | 'Fuera del Agua' | 'Accesorios' | 'Ropa Fitness';
  price: number;
  originalPrice?: number;
  image: string;
  images?: string[];
  swatches: { name: string; hex: string; image?: string; patternImage?: string; variantId?: string }[];
  sizes?: string[];
  material?: string;
  details?: Partial<Record<ProductDetailKey, string>>;
  care?: string;
  editorial?: { heading?: string; intro?: string };
  tag?: 'Novedades' | 'Sale' | 'Bestseller';
  description: string;
  collectionHandles?: string[];
  // Optional: map this product to a Shopify variant GID (gid://...)
  shopifyVariantId?: string;
};

export const categories = [
  {
    name: 'Bikini',
    tagline: 'Texturas y cortes que destacan',
    description: 'Bikinis modernos con detalles seductores y un ajuste perfecto.',
    image: 'https://cdn.shopify.com/s/files/1/0785/3808/0434/collections/fashn-export-1785917768345.png?v=1786819244',
  },
  {
    name: 'Traje de Baño',
    tagline: 'Línea sofisticada',
    description: 'Trajes de baño de una pieza con silueta elegante y comodidad total.',
    image: 'https://cdn.shopify.com/s/files/1/0785/3808/0434/collections/fashn-export-1786843290734.webp?v=1786843340',
  },
  {
    name: 'Tankini',
    tagline: 'Equilibrio entre estilo y libertad',
    description: 'Tankinis de corte refinado para una presencia ligera y femenina.',
    image: 'https://cdn.shopify.com/s/files/1/0785/3808/0434/collections/W69982s.webp?v=1786844011',
  },
  {
    name: 'Trikini',
    tagline: 'Un detalle audaz',
    description: 'Trikinis con proporciones exactas y un aire contemporáneo.',
    image: 'https://cdn.shopify.com/s/files/1/0785/3808/0434/collections/Trikini_leopardo.webp?v=1786845143',
  },
  {
    name: 'Fuera del Agua',
    tagline: 'Estilo en cada paso',
    description: 'Piezas para llevar la misma esencia de lujo fuera del agua.',
    image: 'https://cdn.shopify.com/s/files/1/0785/3808/0434/collections/dff7a81aac6f03af918f5d4b4cc15bda_1.jpg?v=1786989767',
  },

  {
    name: 'Accesorios',
    tagline: 'Los detalles finales',
    description: 'Accesorios para completar y elevar cada look playero.',
    image: 'https://cdn.shopify.com/s/files/1/0785/3808/0434/collections/coconut-ave-la-mer-bucket-hat-model_533x_86b599ba-bf5b-4283-a92c-f2b9d2439171.webp?v=1786989944',
  },

];

export const collection2026Slug = 'coleccion-2026';

export const navLinks = [
  { label: 'Colección 2026', href: `/collections/${collection2026Slug}` },
  { label: 'Mujeres', href: '#categorias' },
  { label: 'Hombres', href: '/collections/hombres' },
];

export const categorySlugs: Record<string, string> = {
  Bikini: 'bikinis',
  'Traje de Baño': 'trajes-de-bano',
  Tankini: 'tankinis',
  Trikini: 'trikinis',
  Kids: 'kids',
  'Fuera del Agua': 'fuera-del-agua',
  Accesorios: 'accesorios',
  Novedades: 'novedades',
  Sale: 'sale',
  'Ropa Fitness': 'ropa-fitness',
};

export const hiddenCategoryNames = new Set(['Lencería', 'Loungewear', 'Trikini']);

export const womenSubcategories = [
  'Novedades',
  'Bikini',
  'Traje de Baño',
  'Tankini',
  'Trikini',
  'Kids',
  'Fuera del Agua',
  'Accesorios',
  'Sale',
].filter((category) => !hiddenCategoryNames.has(category));

export const womenMenuSubcategories = womenSubcategories.filter(
  (category) => !['Novedades', 'Kids'].includes(category),
);

export const footerLinks = {
  'Atención al Cliente': [
    'Envíos y Devoluciones',
    'Guía de Tallas',
    'Cuidado de Prendas',
    'Preguntas Frecuentes',
    'Contáctanos',
  ],
  'La Maison': [
    'Nuestra Historia',
    'Sostenibilidad',
    'Boutiques',
    'Trabaja con Nosotros',
  ],
  'Legal': [
    'Términos y Condiciones',
    'Política de Privacidad',
    'Política de Cookies',
    'Aviso Legal',
  ],
};

export function formatProductName(name: string) {
  return name.replace(/\bTriangulo\b/gi, 'Triángulo');
}

export function localizedProductName(name: string, language: 'pt' | 'en' | 'es' | 'fr' | 'it' | 'de' | 'nl') {
  const formattedName = formatProductName(name);
  if (language !== 'en') return formattedName;

  const englishNames: Record<string, string> = {
    'Vestido Hilo Algodon 100%': '100% Cotton Knit Dress',
    'Vestido Hilo Algodón 100%': '100% Cotton Knit Dress',
  };

  return englishNames[formattedName] ?? formattedName;
}
