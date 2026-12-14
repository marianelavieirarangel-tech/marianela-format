import { analyticItem, track } from '@/lib/analytics';
import { Heart, ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { categoryProducts, productPath, variantPath } from '@/lib/seo';
import { formatProductName, type Product } from '@/data/catalog';
import { formatPrice, type CurrencyCode } from '@/lib/currency';
import { translateLabel, type LanguageCode } from '@/lib/language';
import { optimizeImageUrl, responsiveImage } from '@/lib/images';
import { catalogMatchOffer, emptyCatalogFilters, getCatalogCriteria, type CatalogFilters, type CatalogOffer } from '@/lib/catalog-filters';
import CategoryFilters from './CategoryFilters';

const editorialFilters = ['Todos', 'Novedades', 'Bestseller', 'Sale'] as const;

type CatalogSelection = {
  currency: CurrencyCode;
  filters: CatalogFilters;
  editorial: (typeof editorialFilters)[number];
  sort: 'featured' | 'price-asc' | 'price-desc';
  filtersOpen: boolean;
};

export type CatalogView = { selection: CatalogSelection; scrollTop: number };

type Props = {
  categoryKey: string;
  views: Map<string, CatalogView>;
  products: Product[];
  categoryName: string;
  collectionHandle?: string;
  description: string;
  currency: CurrencyCode;
  onToggleWishlist: (productId: string) => void;
  wishlist: Set<string>;
  onBack: () => void;
  language: LanguageCode;
};

function getProductBadge(product: Product, price: number, originalPrice?: number) {
  if (originalPrice && originalPrice > price) {
    const discount = Math.round(((originalPrice - price) / originalPrice) * 100);
    return `-${discount}%`;
  }

  return product.tag ?? '';
}

export default function CategoryProducts({
  categoryKey,
  views,
  categoryName,
  collectionHandle,
  description,
  products,
  currency,
  onToggleWishlist,
  wishlist,
  onBack,
  language,
}: Props) {
  const [selection, setSelection] = useState<CatalogSelection>(() => views.get(categoryKey)?.selection ?? {
    currency, filters: emptyCatalogFilters, editorial: 'Todos', sort: 'featured', filtersOpen: false,
  });
  const { editorial: activeFilter, sort: sortBy, filtersOpen } = selection;
  const filters = selection.currency === currency ? selection.filters : { ...selection.filters, minPrice: '', maxPrice: '' };
  const updateSelection = (changes: Partial<CatalogSelection>) => {
    const next = { ...selection, currency, filters, ...changes };
    views.set(categoryKey, { selection: next, scrollTop: window.scrollY });
    setSelection(next);
  };

  const rememberScroll = useCallback(() => {
    const view = views.get(categoryKey);
    if (view) view.scrollTop = window.scrollY;
  }, [views, categoryKey]);

  useEffect(() => {
    const previousTop = views.get(categoryKey)?.scrollTop ?? 0;
    const frame = window.requestAnimationFrame(() => {
      window.scrollTo({ top: previousTop, left: 0, behavior: 'instant' });
      window.addEventListener('scroll', rememberScroll, { passive: true });
    });
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('scroll', rememberScroll);
    };
  }, [views, categoryKey, rememberScroll]);

  const criteria = getCatalogCriteria(filters);
  const isSaleSection = categoryName === 'Sale';
  const saleOnly = isSaleSection || activeFilter === 'Sale';
  const collectionProducts = useMemo(() => categoryProducts(products, categoryName, collectionHandle), [products, categoryName, collectionHandle]);

  const filtered = collectionProducts.flatMap((product) => {
    if (activeFilter !== 'Todos' && activeFilter !== 'Sale' && product.tag !== activeFilter) return [];
    const offer = catalogMatchOffer(product, criteria, currency, saleOnly);
    return offer ? [{ product, offer }] : [];
  }).sort((a, b) => {
    if (sortBy === 'price-asc') return a.offer.price - b.offer.price;
    if (sortBy === 'price-desc') return b.offer.price - a.offer.price;
    return 0;
  });
  const isEmptyCollection = categoryName === 'Colección 2026' && collectionProducts.length === 0;
  const hasFilters = criteria.active || activeFilter !== 'Todos';
  const clearFilters = () => updateSelection({ filters: emptyCatalogFilters, editorial: 'Todos' });
  const clearLabel = translateLabel(language, 'Limpiar filtros');

  useEffect(() => {
    if (!views.has(categoryKey)) views.set(categoryKey, { selection, scrollTop: 0 });
  }, [views, categoryKey, selection]);

  return (
    <section className={`min-h-screen ${isEmptyCollection ? 'bg-ink-900' : 'bg-white'}`}>
      <div className={isEmptyCollection ? 'w-full px-0 pb-0' : 'mx-auto w-full max-w-[1560px] px-4 pt-3 pb-20 lg:px-5 lg:pt-8 xl:px-6'}>
        <div className={`grid gap-4 lg:gap-10 ${isEmptyCollection ? '' : 'lg:grid-cols-[230px_minmax(0,1fr)] xl:gap-12'}`}>
          {!isEmptyCollection && <aside className="lg:sticky lg:top-24 lg:h-fit lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto lg:pr-1">
            <button
              type="button"
              onClick={onBack}
              className="group inline-flex min-h-11 items-center gap-2 text-[11px] uppercase tracking-[0.22em] text-ink-600 transition-colors duration-200 hover:text-blush-400 lg:min-h-0 lg:text-[10px] lg:tracking-[0.28em]"
            >
              <ArrowLeft size={14} strokeWidth={1.8} className="group-hover:-translate-x-1 transition-transform" />
              <span>{translateLabel(language, 'Volver')}</span>
            </button>

            <h1 className={`mt-1 font-serif lg:mt-8 font-light tracking-wide leading-tight ${
              isSaleSection
                ? 'text-[2.6rem] text-[#c62828] lg:text-[3.3rem]'
                : 'text-4xl text-ink-900 lg:text-[2.8rem]'
            }`}>
              {translateLabel(language, categoryName)}
            </h1>

            <p className="mt-2 text-sm leading-relaxed text-ink-700 lg:mt-4">
              <span className="line-clamp-2 lg:hidden">{description.match(/^.*?[.!?](?:\s|$)/)?.[0].trim() ?? description}</span>
              <span className="hidden lg:inline">{description}</span>
            </p>

            {collectionProducts.length > 0 && <div className="mt-4 space-y-3 lg:mt-6 lg:space-y-5">
              <div className="relative">
                <CategoryFilters
                  products={collectionProducts}
                  filters={filters}
                  currency={currency}
                  language={language}
                  invalidPrice={criteria.invalidPrice}
                  open={filtersOpen}
                  onToggle={(open) => updateSelection({ filtersOpen: open })}
                  onChange={(filters) => updateSelection({ filters })}
                />
                <label className="absolute right-0 top-0 w-[calc(46%-0.25rem)] lg:relative lg:mt-4 lg:block lg:w-full">
                  <span className="sr-only lg:not-sr-only lg:mb-2 lg:block lg:text-[10px] lg:uppercase lg:tracking-widest lg:text-ink-500">{translateLabel(language, 'Ordenar por')}</span>
                  <select
                    value={sortBy}
                    onChange={(event) => updateSelection({ sort: event.target.value as CatalogSelection['sort'] })}
                    className="min-h-12 w-full appearance-none rounded-sm border border-ink-200 bg-white px-3 pr-7 text-[13px] font-medium text-ink-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink-700 lg:min-h-11 lg:text-xs"
                  >
                    <option value="featured">{translateLabel(language, 'Destacados')}</option>
                    <option value="price-asc">{translateLabel(language, 'Menor precio')}</option>
                    <option value="price-desc">{translateLabel(language, 'Mayor precio')}</option>
                  </select>
                  <span aria-hidden="true" className="pointer-events-none absolute bottom-4 right-3 text-[10px] text-ink-500 lg:bottom-3.5">▾</span>
                </label>
              </div>

              <div aria-label={translateLabel(language, 'Filtrar por')} role="group">
                <div className="flex flex-wrap gap-1.5 lg:gap-2">
                  {editorialFilters.map((filter) => {
                    const isSaleFilter = filter === 'Sale';
                    const isSelected = activeFilter === filter;

                    return (
                      <button
                        key={filter}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => updateSelection({ editorial: filter })}
                        className={`min-h-11 min-w-max flex-1 whitespace-nowrap rounded-sm border px-2.5 py-1.5 text-xs font-medium tracking-wide transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-700 lg:min-h-9 lg:flex-none lg:px-3 ${
                          isSelected
                            ? isSaleFilter
                              ? 'bg-[#c62828] text-white border-[#c62828] shadow-[0_6px_16px_rgba(198,40,40,0.2)]'
                              : 'bg-ink-900 text-white border-ink-900 shadow-[0_6px_16px_rgba(27,23,20,0.12)]'
                            : isSaleFilter
                              ? 'bg-white text-[#c62828] border-[#e7b4b4] hover:border-[#d38383] hover:bg-[#fff5f5]'
                              : 'bg-white text-ink-700 border-ink-200 hover:border-ink-400 hover:bg-ink-50'
                        }`}
                      >
                        {translateLabel(language, filter)}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>}
            <div className="mt-2 flex min-h-7 flex-wrap items-center justify-between gap-x-3 gap-y-1 lg:mt-4">
              <p role="status" className="text-[11px] font-medium uppercase tracking-[0.12em] text-ink-500">
                {filtered.length} {translateLabel(language, filtered.length === 1 ? 'Producto' : 'Productos')}
              </p>
              {hasFilters && <button type="button" onClick={clearFilters} className="min-h-11 px-1 text-sm text-ink-800 underline underline-offset-4 lg:min-h-8 lg:px-0 lg:text-xs">{clearLabel}</button>}
            </div>
          </aside>}

          <div className={isEmptyCollection ? 'min-w-0' : ''}>
            <div className="grid grid-cols-1 gap-x-5 gap-y-12 bg-white md:grid-cols-2 xl:grid-cols-3 xl:gap-x-px">
              {filtered.map(({ product, offer }) => (
                <ProductCard
                  key={`${product.id}-${saleOnly ? offer.variantId ?? "sale" : "catalog"}`}
                  product={product}
                  currency={currency}
                  saleOffer={saleOnly ? offer : undefined}
                  matchPriceLabel={!saleOnly && criteria.active && offer.price !== product.price
                    ? `${translateLabel(language, 'Precio de variante')}: ${formatPrice(offer.price, currency)}` : undefined}
                  onOpenProduct={rememberScroll}
                  onToggleWishlist={onToggleWishlist}
                  isWishlisted={wishlist.has(product.id)}
                />
              ))}
            </div>

            {filtered.length === 0 && (
              isEmptyCollection ? (
                <div className="relative left-1/2 col-span-full min-h-[100svh] w-screen -translate-x-1/2 overflow-hidden bg-ink-900">
                  <img
                    src={optimizeImageUrl('https://res.cloudinary.com/f60ym64z/image/upload/f_auto,q_auto/fashn-export-1789782654167', 1800)}
                    alt="Colección 2026"
                    className="absolute inset-0 h-full w-full object-cover object-[center_top]"
                    loading="eager"
                    {...{ fetchpriority: 'high' }}
                    decoding="async"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-ink-900/45 via-transparent to-transparent" />
                </div>
              ) : (
                <div className="col-span-full py-20 text-center">
                  <p className="text-ink-700 text-sm tracking-wide">{translateLabel(language, hasFilters ? 'No hay productos disponibles con estos filtros.' : 'Todavía no hay productos en esta colección.')}</p>
                  {hasFilters && <button type="button" onClick={clearFilters} className="mt-3 min-h-11 px-4 text-sm font-medium text-ink-900 underline underline-offset-4">{clearLabel}</button>}
                </div>
              )
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function ProductCard({
  product,
  currency,
  matchPriceLabel,
  saleOffer,
  onOpenProduct,
  onToggleWishlist,
  isWishlisted,
}: {
  product: Product;
  currency: CurrencyCode;
  matchPriceLabel?: string;
  saleOffer?: CatalogOffer;
  onOpenProduct: () => void;
  onToggleWishlist: (productId: string) => void;
  isWishlisted: boolean;
}) {
  const navigate = useNavigate();
  const price = saleOffer?.price ?? product.price;
  const originalPrice = saleOffer ? saleOffer.originalPrice : product.originalPrice;
  const href = saleOffer?.variantId ? variantPath(product, saleOffer.variantId) : productPath(product);
  const badgeText = getProductBadge(product, price, originalPrice);
  const [imageIndex, setImageIndex] = useState(0);
  const saleImage = saleOffer?.variantId ? product.variants?.find((variant) => variant.id === saleOffer.variantId)?.image : undefined;
  const images = [...new Set([saleImage ?? product.image, product.image, ...(product.images ?? [])])];
  const displayedImage = images[imageIndex] ?? product.image;
  const selectProduct = () => {
    onOpenProduct();
    track('select_item', { items: [analyticItem(product)] });
  };
  const hasMultipleImages = images.length > 1;

  return (
    <div
      className="group flex flex-col rounded-[18px] border border-[#eadfce] bg-white p-3 shadow-[0_18px_40px_rgba(56,35,26,0.05)] transition-shadow duration-500 hover:shadow-[0_22px_48px_rgba(56,35,26,0.08)] xl:rounded-none xl:border-0 xl:p-0 xl:shadow-none"
    >
      {/* Image */}
      <div 
        className="relative mb-4 aspect-[4/5] cursor-pointer overflow-hidden rounded-[22px] bg-white xl:mb-0 xl:aspect-[2/3] xl:rounded-none"
        onClick={() => { selectProduct(); navigate(href); }}
      >
        <img
          width={product.imageDimensions?.[displayedImage]?.width}
          height={product.imageDimensions?.[displayedImage]?.height}
          src={optimizeImageUrl(displayedImage, 900)}
          srcSet={responsiveImage(displayedImage, [360, 540, 720, 900])}
          sizes="(min-width: 1560px) 410px, (min-width: 1280px) 27vw, (min-width: 1024px) 37vw, (min-width: 768px) 46vw, 92vw"
          alt={product.imageAlt?.[displayedImage] || formatProductName(product.name)}
          className="absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ease-in-out group-hover:scale-[1.02]"
          loading="lazy"
          decoding="async"
        />

        {hasMultipleImages && (
          <>
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                setImageIndex((current) => (current - 1 + images.length) % images.length);
              }}
              className="absolute left-3 top-1/2 z-10 flex -translate-y-1/2 items-center justify-center bg-transparent p-1 text-white mix-blend-difference transition-transform hover:scale-125"
              aria-label={`Foto anterior de ${formatProductName(product.name)}`}
            >
              <ChevronLeft size={16} strokeWidth={1.5} />
            </button>
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                setImageIndex((current) => (current + 1) % images.length);
              }}
              className="absolute right-3 top-1/2 z-10 flex -translate-y-1/2 items-center justify-center bg-transparent p-1 text-white mix-blend-difference transition-transform hover:scale-125"
              aria-label={`Siguiente foto de ${formatProductName(product.name)}`}
            >
              <ChevronRight size={16} strokeWidth={1.5} />
            </button>
          </>
        )}

        {badgeText && (
          <span className="absolute bottom-3 left-3 z-10 inline-flex h-6 min-w-10 items-center justify-center bg-[#1b1714] px-2 text-[9px] font-medium uppercase tracking-[0.12em] text-[#fffaf7]">
            {badgeText}
          </span>
        )}

        {/* Wishlist button */}
        <button
          onClick={(event) => {
            event.stopPropagation();
            onToggleWishlist(product.id);
          }}
          className="absolute bottom-4 right-4 flex h-10 w-10 items-center justify-center rounded-full border border-[#f0e5dd] bg-[#fffdfb]/95 shadow-sm transition-colors duration-200 hover:bg-[#fffaf7]"
          aria-label="Agregar a favoritos"
        >
          <Heart
            size={18}
            strokeWidth={1.5}
            className={`transition-colors duration-200 ${isWishlisted ? 'fill-[#ba826b] stroke-[#ba826b]' : 'stroke-[#3b312e]'}`}
          />
        </button>

      </div>

      {/* Info */}
      <div className="flex-1 xl:px-2 xl:pb-5 xl:pt-3">
        <h3 
          className="mb-2 cursor-pointer font-serif text-[1.35rem] leading-tight text-[#1b1714] transition-colors hover:text-[#ba826b]"
        >
          <Link to={href} onClick={selectProduct}>{formatProductName(product.name)}</Link>
        </h3>
        <p className="mb-3 min-h-[2.5rem] text-sm font-light leading-relaxed text-[#6c5f59] line-clamp-2 xl:hidden">
          {product.description}
        </p>

        {/* Price */}
        <div className="flex items-center gap-2">
          <span className="font-numeric text-[1.02rem] font-medium text-[#1b1714]">{formatPrice(price, currency)}</span>
          {originalPrice && (
            <span className="font-numeric text-sm font-medium text-[#8f7e76] line-through">{formatPrice(originalPrice, currency)}</span>
          )}
        </div>
        {matchPriceLabel && <p className="mt-1 text-sm text-ink-700">{matchPriceLabel}</p>}

        {product.swatches.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5" aria-label="Colores disponibles">
            {product.swatches
              .filter((swatch) => swatch.hex.toLowerCase() !== '#e8dfd6' && swatch.name.trim().toLowerCase() !== 'beige')
              .map((swatch) => (
              <button
                type="button"
                key={swatch.name}
                className="h-3.5 w-3.5 border border-[#cfc2b7] bg-cover bg-center transition-transform hover:scale-110"
                style={{
                  backgroundColor: swatch.hex,
                  ...(swatch.patternImage ? { backgroundImage: `url("${optimizeImageUrl(swatch.patternImage, 120)}")` } : {}),
                }}
                title={swatch.name}
                aria-label={`Ver ${formatProductName(product.name)} en color ${swatch.name}`}
                onClick={() => { onOpenProduct(); navigate(`${productPath(product)}?color=${encodeURIComponent(swatch.name)}`); }}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
