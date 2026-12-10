import { categories, categorySlugs, formatProductName, type Product } from '@/data/catalog';

export const siteOrigin = 'https://www.marianelavieira.com';
export const storeName = 'Marianela Vieira';
export const storePhone = '+51949217304';
export const storeMaps = 'https://www.google.com/maps?cid=3761585660212077571';
const defaultImage = `${siteOrigin}/marianela-logo.png`;

const departmentCopy: Record<string, { name: string; title: string; description: string }> = {
  bikinis: { name: 'Bikini', title: 'Bikinis para mujer en Lima, Perú', description: 'Explora bikinis de Marianela Vieira y consulta las tallas, colores y disponibilidad de cada modelo. Asesoría en Surco y envíos a todo el Perú.' },
  'trajes-de-bano': { name: 'Traje de Baño', title: 'Trajes de baño enterizos para mujer', description: 'Descubre trajes de baño de una pieza de Marianela Vieira. Compara modelos y tallas en línea, con atención en Santiago de Surco y envíos a todo el Perú.' },
  'fuera-del-agua': { name: 'Fuera del Agua', title: 'Ropa de playa y prendas fuera del agua', description: 'Completa tu conjunto con prendas para usar fuera del agua. Revisa materiales, tallas y disponibilidad en la tienda de Marianela Vieira.' },
  tankinis: { name: 'Tankini', title: 'Tankinis para mujer', description: 'Encuentra los tankinis publicados por Marianela Vieira y revisa las tallas y colores antes de elegir.' },
  accesorios: { name: 'Accesorios', title: 'Accesorios de playa', description: 'Explora los accesorios de playa disponibles en Marianela Vieira.' },
  kids: { name: 'Kids', title: 'Trajes de baño infantiles', description: 'Consulta los trajes de baño infantiles disponibles, con tallas y fotos de cada modelo.' },
  hombres: { name: 'Hombres', title: 'Trajes de baño para hombre', description: 'Consulta la colección para hombre de Marianela Vieira.' },
  'coleccion-2026': { name: 'Colección 2026', title: 'Colección 2026 de Marianela Vieira', description: 'Conoce la colección 2026 de Marianela Vieira y consulta las prendas publicadas.' },
  novedades: { name: 'Novedades', title: 'Nuevos bikinis y trajes de baño', description: 'Descubre las nuevas prendas publicadas por Marianela Vieira y revisa su disponibilidad.' },
  'trajes-de-bano-con-short': { name: 'Trajes de baño con short', title: 'Trajes de baño para mujer con short', description: 'Consulta los modelos de traje de baño con short de Marianela Vieira. Revisa por separado las tallas y las características de cada prenda.' },
  'trajes-de-bano-manga-larga': { name: 'Trajes de baño de manga larga', title: 'Trajes de baño de manga larga para mujer', description: 'Explora los modelos de manga larga publicados por Marianela Vieira y revisa la composición, las tallas y la disponibilidad de cada uno.' },
  'ropa-fitness': { name: 'Ropa Fitness', title: 'Ropa fitness para mujer', description: 'Revisa las prendas de ropa fitness publicadas por Marianela Vieira, sus medidas y los colores disponibles.' },
  sale: { name: 'Sale', title: 'Ofertas en trajes de baño y ropa de playa', description: 'Consulta las prendas en oferta de Marianela Vieira y el precio vigente de cada modelo.' },
};

const specialtySlugs = ['trajes-de-bano-con-short', 'trajes-de-bano-manga-larga', 'ropa-fitness'];

const indexablePages: Record<string, [string, string]> = {
  boutiques: ['Tienda de trajes de baño en Santiago de Surco', 'Visita la boutique de Marianela Vieira en Jirón Preciados 145, Santiago de Surco, Lima. Consulta horarios, ubicación y atención personalizada.'],
  'guia-de-tallas': ['Guía de tallas para bikinis y trajes de baño', 'Consulta cómo elegir tu talla de bikini o traje de baño y pide asesoría personalizada a Marianela Vieira.'],
  'licra-brasilena': ['Licra brasileña en trajes de baño', 'Qué revisar al comparar prendas de licra brasileña, cómo evaluar el ajuste y qué datos confirmar antes de comprar un traje de baño.'],
  'cuidado-de-prendas': ['Cómo cuidar tu bikini o traje de baño', 'Consejos de Marianela Vieira para lavar, secar y guardar tus prendas de baño.'],
  'nuestra-historia': ['Sobre Marianela Vieira', 'Conoce la marca peruana de trajes de baño Marianela Vieira y su experiencia en diseño y confección.'],
  'viajes-grupales': ['Viajes grupales', 'Conoce los viajes grupales de Marianela Vieira.'],
};

const otherPages: Record<string, string> = {
  contacto: 'Contacto', sostenibilidad: 'Sostenibilidad', 'trabaja-con-nosotros': 'Trabaja con nosotros',
  'envios-y-devoluciones': 'Política de envíos', 'preguntas-frecuentes': 'Preguntas frecuentes',
  'refund-policy': 'Política de reembolsos y devoluciones', 'terms-of-service': 'Términos y condiciones',
  'privacy-policy': 'Política de privacidad', 'cookie-policy': 'Política de cookies', 'legal-notice': 'Aviso legal',
};

export function productPath(product: Product) {
  return `/product/${encodeURIComponent(product.handle || product.id)}`;
}

export function variantPath(product: Product, id: string) {
  return `${productPath(product)}?variant=${encodeURIComponent(id.split('/').pop() || id)}`;
}

export function categoryProducts(products: Product[], name: string, collectionHandle?: string) {
  if (collectionHandle) return products.filter((product) => product.collectionHandles?.includes(collectionHandle));
  const curatedCollection = [...specialtySlugs, 'hombres'].find((slug) => departmentCopy[slug].name === name);
  return products.filter((product) => {
    if (name === 'Colección 2026') return product.collectionHandles?.includes('coleccion-2026');
    if (name === 'Sale') return product.tag === 'Sale' && product.category !== 'Bikini';
    if (name === 'Novedades') return product.tag === 'Novedades';
    if (curatedCollection) return product.collectionHandles?.includes(curatedCollection) || product.category === name;
    return product.category === name;
  });
}

export function publishedSpecialtyCollections(products: Product[]) {
  const curated = specialtySlugs
    .map((slug) => ({ path: `/collections/${slug}`, ...departmentCopy[slug] }))
    .filter((collection) => categoryProducts(products, collection.name).some((product) => product.availableForSale !== false));
  return [...curated, ...publishedShopifyCollections(products.filter((product) => product.availableForSale !== false)).map((collection) => ({
    path: `/collections/${collection.handle}`, name: collection.title,
  }))];
}

function publishedShopifyCollections(products: Product[]) {
  const collections = products.flatMap((product) => product.collections ?? []);
  return [...new Map(collections
    .filter(({ handle, title }) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(handle) && title?.trim() &&
      !Object.prototype.hasOwnProperty.call(departmentCopy, handle) && !['all', 'frontpage', 'catalog'].includes(handle))
    .map((collection) => [collection.handle, collection])).values()];
}

export type PageMeta = {
  status: 200 | 404;
  title: string;
  description: string;
  path: string;
  index: boolean;
  image: string;
  imageAlt: string;
  product?: Product;
  category?: { name: string; description: string; collectionHandle?: string };
};

function page(path: string, title: string, description: string, index = true): PageMeta {
  return { status: 200, path, title: `${title} | ${storeName}`, description, index, image: defaultImage, imageAlt: storeName };
}

export function getPage(path: string, products: Product[]): PageMeta {
  const normalized = path.replace(/\/+$/, '') || '/';
  if (normalized === '/') {
    return page('/', 'Bikinis y trajes de baño en Perú', 'Descubre bikinis y trajes de baño de Marianela Vieira. Atención personalizada en Santiago de Surco, Lima, y envíos a todo el Perú.');
  }
  const segments = normalized.slice(1).split('/');
  const [prefix, slug] = segments;
  if (segments.length === 2 && (prefix === 'product' || prefix === 'products')) {
    const product = products.find((item) => item.handle === slug || item.id === slug);
    if (product) {
      const name = formatProductName(product.name);
      const title = product.seo?.title?.trim() || name;
      const description = product.seo?.description?.trim() ||
        (product.description === 'Una pieza de Marianela Vieira.' ? `${name}. Consulta fotos, tallas y disponibilidad en Marianela Vieira.` : product.description);
      return {
        ...page(productPath(product), title.replace(/\s*\|\s*Marianela Vieira$/i, ''), description.replace(/\s+/g, ' ').trim().slice(0, 165)),
        image: product.image, imageAlt: product.imageAlt?.[product.image] || name, product,
      };
    }
  }
  if ((segments.length === 2 && ['collections', 'collection', 'category'].includes(prefix)) || segments.length === 1) {
    const categorySlug = segments.length === 1 ? prefix : slug;
    const department = departmentCopy[categorySlug];
    if (Object.prototype.hasOwnProperty.call(departmentCopy, categorySlug)) {
      const items = categoryProducts(products, department.name);
      const image = categories.find((item) => item.name === department.name)?.image;
      return {
        ...page(`/collections/${categorySlug}`, department.title, department.description, items.some((item) => item.availableForSale !== false)),
        ...(image ? { image, imageAlt: department.name } : {}),
        category: department,
      };
    }
    if (segments.length === 2) {
      const collection = publishedShopifyCollections(products).find((item) => item.handle === categorySlug);
      if (collection) {
        const description = collection.description?.trim() || collection.seo?.description?.trim() ||
          `Encuentra ${collection.title} de Marianela Vieira. Consulta tallas, precios y disponibilidad.`;
        const items = categoryProducts(products, collection.title, collection.handle);
        const image = items[0]?.image;
        return {
          ...page(`/collections/${collection.handle}`, (collection.seo?.title?.trim() || collection.title).replace(/\s*\|\s*Marianela Vieira$/i, ''),
            (collection.seo?.description?.trim() || description).replace(/\s+/g, ' ').slice(0, 165),
            items.some((item) => item.availableForSale !== false)),
          ...(image ? { image, imageAlt: items[0].imageAlt?.[image] || collection.title } : {}),
          category: { name: collection.title, description, collectionHandle: collection.handle },
        };
      }
    }
  }
  if (segments.length === 2 && (prefix === 'pages' || prefix === 'policies')) {
    if (prefix === 'pages' && Object.prototype.hasOwnProperty.call(indexablePages, slug)) return page(normalized, ...indexablePages[slug]);
    if (Object.prototype.hasOwnProperty.call(otherPages, slug)) {
      const policy = slug.endsWith('-policy') || ['terms-of-service', 'legal-notice', 'envios-y-devoluciones'].includes(slug);
      return page(`/${policy ? 'policies' : 'pages'}/${slug}`, otherPages[slug], `${otherPages[slug]} de Marianela Vieira.`, false);
    }
  }
  return { ...page(normalized, 'Página no encontrada', 'Consulta el catálogo de Marianela Vieira.', false), status: 404 };
}

export function sitemapPages(products: Product[]): { path: string; lastmod?: string }[] {
  return [
    { path: '/' },
    ...Object.keys(indexablePages).map((slug) => ({ path: `/pages/${slug}` })),
    ...Object.keys(departmentCopy)
      .filter((slug) => categoryProducts(products, departmentCopy[slug].name).some((product) => product.availableForSale !== false))
      .map((slug) => ({ path: `/collections/${slug}` })),
    ...publishedShopifyCollections(products.filter((product) => product.availableForSale !== false))
      .map(({ handle }) => ({ path: `/collections/${handle}` })),
    ...products.map((product) => ({ path: productPath(product), lastmod: product.updatedAt })),
  ];
}

export function productCategoryPath(product: Product) {
  return `/collections/${categorySlugs[product.category] || 'accesorios'}`;
}
