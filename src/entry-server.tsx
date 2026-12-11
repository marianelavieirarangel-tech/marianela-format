import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server';
import App from '@/App';
import { formatProductName, hiddenCategoryNames } from '@/data/catalog';
import { mapShopifyCatalog, type ShopifyCatalogResponse } from '@/lib/shopify';
import { getPage, siteOrigin, sitemapPages, storeName, variantPath, type PageMeta } from '@/lib/seo';
import { merchantAttributes, variantIdentifiers, variantOriginalPrice } from '@/lib/merchant';
import { structuredData } from '@/lib/structured-data';
import { requestedVariant } from '@/lib/variants';

const html = (value: string) => value.replace(/[&<>"']/g, (character) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[character]!));

const safeJson = (value: unknown) => JSON.stringify(value).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');

function metaTags(page: PageMeta, searchParams: URLSearchParams, googleVerification?: string) {
  const variant = page.product && requestedVariant(page.product, searchParams.get('variant') ?? undefined);
  const image = variant?.image || page.image;
  const imageAlt = page.product?.imageAlt?.[image] || (image !== page.image && page.product
    ? [formatProductName(page.product.name), variant?.color].filter(Boolean).join(', ')
    : page.imageAlt);
  const dimensions = page.product?.imageDimensions?.[image];
  const pricedVariant = variant ?? page.product?.variants?.find((entry) => entry.currency === 'PEN' && entry.price === page.product?.price);
  const price = pricedVariant?.currency === 'PEN' && Number.isFinite(pricedVariant.price) && pricedVariant.price >= 0
    ? pricedVariant.price.toFixed(2) : undefined;
  const tags = [
    ['name', 'description', page.description],
    ['name', 'robots', page.index ? 'index, follow' : 'noindex, follow'],
    ['property', 'og:site_name', storeName],
    ['property', 'og:locale', 'es_PE'],
    ['property', 'og:type', page.product ? 'product' : 'website'],
    ['property', 'og:title', page.title],
    ['property', 'og:description', page.description],
    ['property', 'og:url', siteOrigin + page.path],
    ['property', 'og:image', image],
    ...(image.startsWith('https://') ? [['property', 'og:image:secure_url', image]] : []),
    ...(dimensions ? [
      ['property', 'og:image:width', String(dimensions.width)],
      ['property', 'og:image:height', String(dimensions.height)],
    ] : []),
    ['property', 'og:image:alt', imageAlt],
    ...(price === undefined ? [] : [['property', 'product:price:amount', price], ['property', 'product:price:currency', 'PEN']]),
    ['name', 'twitter:card', 'summary_large_image'],
    ['name', 'twitter:title', page.title],
    ['name', 'twitter:description', page.description],
    ['name', 'twitter:image', image],
    ['name', 'twitter:image:alt', imageAlt],
  ];
  return [
    `<title>${html(page.title)}</title>`,
    `<link rel="canonical" href="${html(siteOrigin + page.path)}">`,
    ...(googleVerification && /^[a-zA-Z0-9_-]{8,160}$/.test(googleVerification)
      ? [`<meta name="google-site-verification" content="${googleVerification}">`] : []),
    ...tags.map(([key, name, value]) => `<meta ${key}="${name}" content="${html(value)}">`),
    ...(page.index ? [`<script type="application/ld+json" id="structured-data">${safeJson(structuredData(page))}</script>`] : []),
  ].join('\n');
}

export function storefrontResponse(request: URL, catalog: ShopifyCatalogResponse, template: string, googleVerification?: string) {
  const products = mapShopifyCatalog(catalog).filter((product) => !hiddenCategoryNames.has(product.category));
  if (request.pathname === '/sitemap.xml') {
    const entries = sitemapPages(products).map(({ path, lastmod }) =>
      `<url><loc>${html(siteOrigin + path)}</loc>${lastmod ? `<lastmod>${html(lastmod)}</lastmod>` : ''}</url>`);
    return { status: 200, contentType: 'application/xml; charset=utf-8', body: `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${entries.join('')}</urlset>` };
  }
  if (request.pathname === '/merchant-feed.xml') {
    const entries = products.flatMap((product) => (product.variants ?? []).filter((variant) => variant.currency === 'PEN' && Number.isFinite(variant.price) && variant.price >= 0).map((variant) => {
      const original = variantOriginalPrice(variant);
      const identifiers = variantIdentifiers(variant);
      const identifierExists = identifiers.gtin || identifiers.mpn ? 'yes' : variant.barcode === null || variant.barcode === '' ? 'no' : undefined;
      const fields = {
        id: variant.id.split('/').pop(),
        item_group_id: (product.variants?.length ?? 0) > 1 && (variant.size || variant.color) ? product.id : undefined,
        title: [formatProductName(product.name), variant.color, variant.size].filter(Boolean).join(' · ').slice(0, 150),
        description: product.description.slice(0, 5000),
        link: siteOrigin + variantPath(product, variant.id),
        image_link: variant.image || product.image,
        price: `${(original ?? variant.price).toFixed(2)} PEN`,
        sale_price: original !== undefined ? `${variant.price.toFixed(2)} PEN` : undefined,
        availability: variant.available ? 'in_stock' : 'out_of_stock',
        brand: product.brand || storeName,
        condition: 'new',
        identifier_exists: identifierExists,
        ...identifiers,
        ...merchantAttributes(product),
        product_type: product.category,
        size: variant.size,
        color: variant.color,
      };
      const tags = Object.entries(fields).flatMap(([name, value]) => value ? [`<g:${name}>${html(value)}</g:${name}>`] : []);
      const additional = (product.images ?? []).filter((image) => image !== fields.image_link).slice(0, 10)
        .map((image) => `<g:additional_image_link>${html(image)}</g:additional_image_link>`);
      return `<item>${tags.join('')}${additional.join('')}</item>`;
    }));
    return { status: 200, contentType: 'application/xml; charset=utf-8', body: `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:g="http://base.google.com/ns/1.0"><channel><title>${storeName}</title><link>${siteOrigin}</link><description>Catálogo publicado de Marianela Vieira</description>${entries.join('')}</channel></rss>` };
  }

  const page = getPage(request.pathname, products);
  if (page.status === 200 && request.pathname !== page.path) {
    return { status: 308, location: page.path + request.search, body: '' };
  }
  const product = page.product;
  const initialProducts = product
    ? [product, ...products.filter((item) => item.id !== product.id && item.category === product.category).slice(0, 4)]
    : products;
  const content = renderToString(
    <StaticRouter location={request.pathname + request.search}>
      <App initialProducts={initialProducts} partialCatalog={Boolean(product)} />
    </StaticRouter>,
  );
  return {
    status: page.status,
    contentType: 'text/html; charset=utf-8',
    body: template
      .replace(/<!--seo-start-->[\s\S]*?<!--seo-end-->/, () => metaTags(page, request.searchParams, googleVerification))
      .replace('<body>', () => `<body data-server-path="${html(page.path)}">`)
      .replace('<div id="root"></div>', () => `<div id="root">${content}</div><script type="application/json" id="initial-catalog"${product ? ' data-partial="true"' : ''}>${safeJson(initialProducts)}</script>`),
  };
}
