import { variantOriginalPrice } from '@/lib/merchant';
import { shippingPolicyPath, freeLimaShippingMinimum } from '@/lib/store-policy';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import ProductReviews from '@/components/ProductReviews';
import ProductShare from '@/components/ProductShare';
import { localizedProductName, type Product } from '@/data/catalog';
import type { CartItem } from '@/components/QuickAddModal';
import { formatPrice, type CurrencyCode } from '@/lib/currency';
import { translateLabel, type LanguageCode } from '@/lib/language';
import { optimizeImageUrl, responsiveImage } from '@/lib/images';

import { productCategoryPath, productPath, siteOrigin, variantPath } from '@/lib/seo';
import { requestedVariant as findRequestedVariant, selectVariant } from '@/lib/variants';

type Props = {
  product: Product;
  related: Product[];
  currency: CurrencyCode;
  onAddToCart: (item: CartItem) => void;
  isWishlisted: boolean;
  onToggleWishlist: (productId: string) => void;
  language: LanguageCode;
  initialColor?: string;
  initialVariant?: string;
};

const displaySizes = ['XS', 'S', 'M', 'L', 'XL'] as const;
const defaultBikiniSizes = ['S', 'M', 'L'] as const;

function getAvailableSizes(product: Product) {
  const shopifySizes = new Set(
    (product.sizes ?? [])
      .map((size) => size.trim().toUpperCase())
      .filter((size): size is (typeof displaySizes)[number] => displaySizes.includes(size as (typeof displaySizes)[number])),
  );

  if (shopifySizes.has('S') && shopifySizes.has('M') && shopifySizes.has('L')) {
    return shopifySizes;
  }

  return new Set(defaultBikiniSizes);
}

export default function ProductDetail({
  product,
  related,
  currency,
  onAddToCart,
  isWishlisted,
  onToggleWishlist,
  language,
  initialColor,
  initialVariant,
}: Props) {
  const requestedVariant = findRequestedVariant(product, initialVariant);
  const initialSwatch = product.swatches.find((swatch) => swatch.name === (requestedVariant?.color ?? initialColor)) ?? product.swatches[0];
  const preferredSize = requestedVariant?.size ?? '';
  const preferredColor = initialSwatch?.name ?? '';
  const [selectedSize, setSelectedSize] = useState(preferredSize);
  const [sizeError, setSizeError] = useState(false);
  const [selectedColor, setSelectedColor] = useState(preferredColor);
  const [showAllColors, setShowAllColors] = useState(false);
  const [openInfo, setOpenInfo] = useState<'description' | 'material' | 'care' | null>('description');
  const baseSizes = getAvailableSizes(product);
  const knownSizes = product.variants?.some((variant) => variant.size);
  const sizes = knownSizes ? [...new Set(product.variants!.flatMap((variant) => variant.size ? [variant.size] : []))] : displaySizes;
  const availableSizes = knownSizes ? new Set(sizes.filter((size) => selectVariant(product, size, selectedColor))) : baseSizes;
  const activeVariant = selectVariant(product, selectedSize, selectedColor);
  const requiresSize = knownSizes || !product.variants?.length;
  const requestedSelection = requestedVariant && (requestedVariant.color ?? '') === selectedColor &&
    (requestedVariant.size ?? '') === selectedSize;
  const selectedVariant = activeVariant ?? (requestedSelection ? requestedVariant : undefined);
  const originalPrice = selectedVariant ? variantOriginalPrice(selectedVariant) : product.originalPrice;
  const available = selectedVariant?.available ?? product.availableForSale;
  const gallery = product.images?.length ? product.images : [product.image];
  const preferredImage = requestedVariant?.image ?? initialSwatch?.image ?? gallery[0];
  const [selectedImage, setSelectedImage] = useState(preferredImage);
  const displayName = localizedProductName(product.name, language);
  const sharePath = selectedVariant ? variantPath(product, selectedVariant.id) : productPath(product);
  const galleryImages = [
    selectedImage,
    ...gallery.filter((image) => image !== selectedImage),
  ];
  useEffect(() => {
    setSelectedImage(preferredImage);
    setSelectedColor(preferredColor);
    setShowAllColors(false);
    setOpenInfo('description');
    setSelectedSize(preferredSize);
    setSizeError(false);
  }, [preferredColor, preferredImage, preferredSize, product.id]);

  const handleSelectColor = (swatch: Product['swatches'][number]) => {
    setSelectedColor(swatch.name);
    if (swatch.image) setSelectedImage(swatch.image);
  };

  const handleAddToCart = () => {
    if ((requiresSize && !selectedSize) || (product.variants?.length && !activeVariant)) {
      setSizeError(true);
      return;
    }
    setSizeError(false);
    onAddToCart({
      product,
      quantity: 1,
      size: selectedSize,
      color: selectedColor,
    });
  };

  return (
    <div className="min-h-screen bg-white">
      <div className="mx-auto max-w-none px-4 pt-0 pb-10 lg:px-0 lg:pb-16">
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-2 lg:gap-0">
          {/* Gallery */}
          <div className="grid auto-cols-[92%] grid-flow-col gap-2 overflow-x-auto snap-x snap-mandatory sm:grid-flow-row sm:grid-cols-2 sm:gap-0 sm:overflow-visible sm:snap-none" aria-label="Galería de imágenes">
            {galleryImages.map((image, index) => (
              <button
                key={`${image}-${index}`}
                type="button"
                onClick={(event) => {
                  setSelectedImage(image);
                  event.currentTarget.parentElement?.scrollTo({ left: 0, behavior: 'instant' });
                }}
                className={`group relative snap-start overflow-hidden bg-white ${
                    index === 0
                      ? 'sm:col-span-2 aspect-[3/4]'
                      : index === 3
                        ? 'sm:col-span-2 aspect-square'
                        : 'aspect-[1.08]'
                  }`}
                aria-label={`Ver imagen ${index + 1}`}
              >
                <img
                  width={product.imageDimensions?.[image]?.width}
                  height={product.imageDimensions?.[image]?.height}
                  src={optimizeImageUrl(image, 960)}
                  srcSet={responsiveImage(image, [360, 540, 800, 1200, 1600])}
                  sizes={index === 0 ? '(min-width: 1024px) 50vw, 100vw' : '(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw'}
                  alt={product.imageAlt?.[image] || (index === 0
                    ? [displayName, product.swatches.find((swatch) => swatch.name === selectedColor && swatch.image === image)?.name].filter(Boolean).join(', ')
                    : `${displayName}, vista ${index + 1}`)}
                  className={`h-full w-full transition-transform duration-500 group-hover:scale-[1.02] ${
                    index === 0 ? 'object-contain object-top' : 'object-cover'
                  }`}
                  loading={index === 0 ? 'eager' : 'lazy'}
                  {...{ fetchpriority: index === 0 ? 'high' : 'auto' }}
                  decoding="async"
                />
              </button>
            ))}
          </div>

          {/* Info */}
          <div className="flex h-fit w-full max-w-[430px] flex-col bg-white lg:sticky lg:top-[10.5rem] lg:self-start lg:justify-self-center lg:pt-2">
            {product.tag && (
              <div className="mb-4">
                <span className="inline-block rounded-full bg-[#1b1714] px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.18em] text-[#f8f1eb]">
                  {product.tag}
                </span>
              </div>
            )}

            <h1 className="mb-1 font-serif text-2xl font-light tracking-normal text-[#1b1714] lg:text-[2rem]">
              {displayName}
            </h1>

            <div className="mb-6 flex items-center gap-3 pb-4">
              <span className="font-numeric text-2xl font-medium text-[#1b1714]">
                {formatPrice(selectedVariant?.price ?? product.price, currency)}
              </span>
              {originalPrice && (
                <span className="font-numeric text-base font-medium text-[#8f7e76] line-through">
                  {formatPrice(originalPrice, currency)}
                </span>
              )}
              <button
                type="button"
                onClick={() => onToggleWishlist(product.id)}
                className="ml-auto flex h-8 w-8 items-center justify-center rounded-full border border-[#e0d4c8] text-[#1b1714] transition-colors hover:border-[#ba826b] hover:text-[#ba826b]"
                aria-label={isWishlisted ? 'Quitar de favoritos' : 'Agregar a favoritos'}
              >
                <Heart
                  size={16}
                  strokeWidth={1.7}
                  className={isWishlisted ? 'fill-[#ba826b] text-[#ba826b]' : ''}
                />
              </button>
            </div>

            {product.swatches.length > 0 && (
              <div className="mb-6">
                <div className="mb-4 flex items-baseline gap-2">
                  <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#1b1714]">{translateLabel(language, 'Color')}</p>
                  <span className="text-[11px] uppercase tracking-[0.18em] text-[#8f7e76]">·</span>
                  <p className="text-[11px] uppercase tracking-[0.18em] text-[#8f7e76]">{selectedColor}</p>
                </div>
                <div className="grid max-w-[20rem] grid-cols-4 gap-0">
                  {(showAllColors ? product.swatches : product.swatches.slice(0, 8)).map((swatch) => (
                    <button
                      key={swatch.name}
                      type="button"
                      aria-label={swatch.name}
                      aria-pressed={selectedColor === swatch.name}
                      onClick={() => handleSelectColor(swatch)}
                      className={`relative aspect-square overflow-hidden border-b border-r bg-cover bg-center transition-all ${
                        selectedColor === swatch.name
                          ? 'border-2 border-[#1b1714]'
                          : 'border-[#d9d0c8] hover:border-[#8f7e76]'
                      }`}
                      style={{
                        backgroundColor: swatch.hex,
                        ...(swatch.image
                          ? { backgroundImage: `url("${optimizeImageUrl(swatch.image, 240)}")` }
                          : swatch.patternImage
                            ? { backgroundImage: `url("${optimizeImageUrl(swatch.patternImage, 240)}")` }
                            : {}),
                      }}
                      title={swatch.name}
                    />
                  ))}
                  {!showAllColors && product.swatches.length > 8 && (
                    <button
                      type="button"
                      onClick={() => setShowAllColors(true)}
                      className="aspect-square border-b border-r border-[#1b1714] bg-[#050505] text-xs font-medium text-white transition-colors hover:bg-[#242424]"
                      aria-label={`Mostrar ${product.swatches.length - 8} colores más`}
                    >
                      +{product.swatches.length - 8}
                    </button>
                  )}
                </div>
              </div>
            )}

            {requiresSize && <div className="mb-7">
              <div className="mb-4 flex items-baseline justify-between gap-4">
                <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#1b1714]">{translateLabel(language, 'Talla')}</p>
                <Link
                  to="/pages/guia-de-tallas"
                  className="text-[11px] uppercase tracking-[0.18em] text-[#bb8a7d] underline-offset-4 transition-colors hover:text-[#1b1714] hover:underline"
                >
                  {translateLabel(language, 'Guía de tallas')}
                </Link>
              </div>
              <div className="grid w-fit grid-cols-5 border-l border-t border-[#d9d0c8]">
                {sizes.map((size) => (
                  <button
                    key={size}
                    type="button"
                    disabled={!availableSizes.has(size)}
                    onClick={() => {
                      setSelectedSize(size);
                      setSizeError(false);
                    }}
                    className={`relative min-w-14 border-b border-r px-2 py-2.5 text-xs font-medium uppercase tracking-[0.18em] transition-all ${
                      !availableSizes.has(size)
                        ? 'cursor-default border-[#d6d1cc] bg-[#e8e5e2] text-[#98918b]'
                        : selectedSize === size
                        ? 'border-[#1b1714] bg-[#1b1714] text-[#f8f3ef]'
                        : 'border-[#d9d0c8] bg-white text-[#1b1714] hover:bg-white'
                    }`}
                    aria-label={!availableSizes.has(size) ? `Talla ${size} agotada` : `Seleccionar talla ${size}`}
                    aria-pressed={selectedSize === size}
                  >
                    {size}
                    {!availableSizes.has(size) && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0"
                        style={{
                          background: 'linear-gradient(to top right, transparent 49%, #98918b 49.5%, #98918b 50.5%, transparent 51%)',
                        }}
                      />
                    )}
                  </button>
                ))}
              </div>
              {sizeError && (
                <p className="mt-3 text-sm font-light text-[#b46b5d]">Elige una talla y color disponibles.</p>
              )}
            </div>}

            {product.availableForSale !== undefined && <p className="mb-3 text-sm text-ink-700">{available ? 'Disponible' : 'Agotado'}</p>}
            <div className="mb-6">
              <button
                type="button"
                onClick={handleAddToCart}
                disabled={available === false}
                className="w-full bg-[#1b1714] py-4 text-sm font-medium uppercase tracking-[0.22em] text-[#f8f3ef] transition-all hover:bg-[#ba826b] hover:shadow-[0_14px_28px_rgba(186,130,107,0.28)]"
              >
                {translateLabel(language, 'Agregar al carrito')}
              </button>
            </div>

            <div className="mb-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-ink-700">
              <Link to={shippingPolicyPath} className="underline underline-offset-4">
                Envío gratis en Lima Metropolitana desde S/ {freeLimaShippingMinimum}
              </Link>
              <a href="https://wa.me/51949217304" className="underline underline-offset-4" target="_blank" rel="noreferrer">
                Asesoría de talla por WhatsApp
              </a>
              <ProductShare key={sharePath} title={displayName} url={siteOrigin + sharePath} language={language} />
            </div>

            <div className="mb-8 border-t border-[#e3d8ce]">
              {[
                { key: 'description' as const, label: 'Descripción', value: product.description },
                ...(product.material ? [{ key: 'material' as const, label: 'Materiales', value: product.material }] : []),
                { key: 'care' as const, label: 'Instrucciones de cuidado', value: product.care ?? 'Sigue las instrucciones de cuidado indicadas en la etiqueta de la prenda.' },
              ].map((item) => {
                const isOpen = openInfo === item.key;
                return (
                  <div key={item.key} className="border-b border-[#e3d8ce]">
                    <button
                      type="button"
                      onClick={() => setOpenInfo(isOpen ? null : item.key)}
                      className="flex w-full items-center justify-between py-4 text-left text-[11px] font-medium uppercase tracking-[0.2em] text-[#1b1714]"
                      aria-expanded={isOpen}
                    >
                      {item.label}
                      <span className="text-xl font-light leading-none">{isOpen ? '−' : '+'}</span>
                    </button>
                    {isOpen && (
                      <p className="whitespace-pre-line pb-4 text-sm font-light leading-relaxed text-[#6c5f59]">
                        {item.value}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap gap-4 text-sm">
              <Link to={productCategoryPath(product)} className="underline underline-offset-4">Ver más de {product.category}</Link>
              <Link to="/policies/refund-policy" className="underline underline-offset-4">Política de devoluciones</Link>
            </div>
            {related.length > 0 && (
              <section className="mt-8 border-t border-ink-200 pt-5">
                <h2 className="mb-3 font-serif text-xl">También te puede interesar</h2>
                <ul className="space-y-2 text-sm">
                  {related.map((item) => <li key={item.id}><Link to={productPath(item)} className="underline underline-offset-4">{item.name}</Link></li>)}
                </ul>
              </section>
            )}

          </div>
        </div>
      </div>
      <ProductReviews key={product.id} product={product} />
    </div>
  );
}
