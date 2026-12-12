import { storePhone } from '@/lib/store-contact';
import { productDetailFields } from '@/lib/product-presentation';
import { variantIdentifiers } from '@/lib/merchant';
import { domesticReturnDays, returnsPolicyPath } from '@/lib/store-policy';
import { formatProductName, type Product } from '@/data/catalog';
import { getPage, productCategoryPath, siteOrigin, storeMaps, storeName, variantPath, type PageMeta } from '@/lib/seo';

const organization = {
  '@type': ['Organization', 'OnlineStore'],
  '@id': `${siteOrigin}/#organization`,
  name: storeName,
  url: siteOrigin,
  logo: `${siteOrigin}/marianela-logo.png`,
  sameAs: ['https://www.instagram.com/marianela_official/'],
  hasMerchantReturnPolicy: {
    '@type': 'MerchantReturnPolicy',
    applicableCountry: 'PE',
    returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
    merchantReturnDays: domesticReturnDays,
    returnMethod: ['https://schema.org/ReturnByMail', 'https://schema.org/ReturnInStore'],
    returnFees: 'https://schema.org/ReturnFeesCustomerResponsibility',
    refundType: 'https://schema.org/FullRefund',
    merchantReturnLink: siteOrigin + returnsPolicyPath,
  },
};

export function structuredData(page: PageMeta) {
  const graph: Record<string, unknown>[] = [organization];
  if (page.path === '/') {
    graph.push({ '@type': 'WebSite', name: storeName, url: siteOrigin, publisher: { '@id': organization['@id'] } });
  }
  if (page.path === '/pages/boutiques') {
    graph.push({
      '@type': 'ClothingStore',
      '@id': `${siteOrigin}/pages/boutiques#tienda`,
      name: storeName,
      url: `${siteOrigin}/pages/boutiques`,
      parentOrganization: { '@id': organization['@id'] },
      telephone: storePhone,
      hasMap: storeMaps,
      address: {
        '@type': 'PostalAddress', streetAddress: 'Jirón Preciados 145',
        addressLocality: 'Santiago de Surco', addressRegion: 'Lima', postalCode: '15038', addressCountry: 'PE',
      },
      openingHours: 'Mo-Sa 09:00-21:00',
    });
  }
  if (page.product) graph.push(productData(page.product, page.path));

  if (page.path !== '/') {
    const department = page.product && productCategoryPath(page.product);
    const trail = [
      { name: 'Inicio', url: `${siteOrigin}/` },
      ...(department ? [{ name: getPage(department, []).category?.name || page.product!.category, url: siteOrigin + department }] : []),
      { name: page.product ? formatProductName(page.product.name) : page.title.replace(` | ${storeName}`, ''), url: siteOrigin + page.path },
    ];
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: trail.map(({ name, url }, index) => ({ '@type': 'ListItem', position: index + 1, name, item: url })),
    });
  }
  return { '@context': 'https://schema.org', '@graph': graph };
}

function productData(product: Product, path: string) {
  const additionalProperty = productDetailFields.flatMap(({ key, label }) => {
    const value = product.details?.[key];
    return value ? [{ '@type': 'PropertyValue', name: label, value }] : [];
  });
  const attributes = {
    name: formatProductName(product.name),
    description: product.description,
    image: product.images?.length ? product.images : [product.image],
    brand: { '@type': 'Brand', name: product.brand || storeName },
    material: product.material || undefined,
    ...(additionalProperty.length ? { additionalProperty } : {}),
  };
  const url = siteOrigin + path;
  const variants = (product.variants ?? []).filter((variant) => variant.currency === 'PEN' && Number.isFinite(variant.price));
  const dimensions = [
    new Set(variants.map((variant) => variant.size).filter(Boolean)).size > 1 ? 'https://schema.org/size' : null,
    new Set(variants.map((variant) => variant.color).filter(Boolean)).size > 1 ? 'https://schema.org/color' : null,
  ].filter(Boolean);
  const offer = (variant: NonNullable<Product['variants']>[number], link: string) => ({
    '@type': 'Offer',
    url: link,
    price: variant.price,
    priceCurrency: variant.currency,
    availability: `https://schema.org/${variant.available ? 'InStock' : 'OutOfStock'}`,
    itemCondition: 'https://schema.org/NewCondition',
    seller: { '@id': organization['@id'] },
  });
  if (variants.length > 1 && dimensions.length) {
    return {
      '@type': 'ProductGroup', ...attributes, url, productGroupID: product.id, variesBy: dimensions,
      hasVariant: variants.map((variant) => {
        const link = siteOrigin + variantPath(product, variant.id);
        return {
          '@type': 'Product', ...attributes,
          name: [attributes.name, variant.color, variant.size].filter(Boolean).join(' · '),
          url: link, color: variant.color, size: variant.size, sku: variant.sku || undefined, ...variantIdentifiers(variant),
          ...(variant.image ? { image: [variant.image] } : {}),
          offers: offer(variant, link),
        };
      }),
    };
  }
  return {
    '@type': 'Product', ...attributes, url, sku: variants[0]?.sku || undefined,
    ...(variants.length === 1 ? {
      ...variantIdentifiers(variants[0]),
      color: variants[0].color,
      size: variants[0].size,
      offers: offer(variants[0], siteOrigin + variantPath(product, variants[0].id)),
    } : variants.length ? { offers: variants.map((variant) => offer(variant, siteOrigin + variantPath(product, variant.id))) } : {}),
  };
}
