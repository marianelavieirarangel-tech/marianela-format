import { variantOriginalPrice } from '@/lib/merchant';
import { domesticReturnDays, freeLimaShippingMinimum, prepaidPreparationBusinessHours, returnsPolicyPath, shippingPolicyPath } from '@/lib/store-policy';
import { productDetailFields } from '@/lib/product-presentation';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, MessageCircle, PackageCheck, Star, Truck } from 'lucide-react';
import ProductGallery from '@/components/ProductGallery';
import PaymentTrust from '@/components/PaymentTrust';
import ProductReviews, { type ReviewSummary } from '@/components/ProductReviews';
import ProductShare from '@/components/ProductShare';
import { localizedProductName, type Product } from '@/data/catalog';
import type { CartItem } from '@/components/QuickAddModal';
import { formatPrice, type CurrencyCode } from '@/lib/currency';
import { translateLabel, type LanguageCode } from '@/lib/language';
import { optimizeImageUrl } from '@/lib/images';

import { productCategoryPath, productPath, siteOrigin, storePhone, variantPath } from '@/lib/seo';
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
  const [reviewSummary, setReviewSummary] = useState<ReviewSummary>();
  const reviews = reviewSummary?.productId === product.id && reviewSummary.count > 0 ? reviewSummary : undefined;
  const [selectedSize, setSelectedSize] = useState(preferredSize);
  const [sizeError, setSizeError] = useState(false);
  const [selectedColor, setSelectedColor] = useState(preferredColor);
  const [showAllColors, setShowAllColors] = useState(false);
  const [openInfo, setOpenInfo] = useState<'description' | 'material' | 'care' | null>('description');
  const variants = product.variants ?? [];
  const hasVariants = variants.length > 0;
  const sizes = [...new Set(hasVariants
    ? variants.flatMap((variant) => variant.size ? [variant.size] : [])
    : product.sizes ?? [])];
  const requiresSize = sizes.length > 0;
  const showSizeInfo = requiresSize || product.category !== 'Accesorios';
  const availableSizes = new Set(sizes.filter((size) => hasVariants
    ? Boolean(selectVariant(product, size, selectedColor))
    : product.availableForSale !== false));
  const activeVariant = selectVariant(product, selectedSize, selectedColor);
  const requestedSelection = requestedVariant && (requestedVariant.color ?? '') === selectedColor &&
    (requestedVariant.size ?? '') === selectedSize;
  const selectedVariant = activeVariant ?? (requestedSelection ? requestedVariant : undefined);
  const originalPrice = selectedVariant ? variantOriginalPrice(selectedVariant) : product.originalPrice;
  const price = selectedVariant?.price ?? product.price;
  const savings = originalPrice && originalPrice > price && (!hasVariants || selectedVariant)
    ? originalPrice - price : 0;
  const details = productDetailFields.flatMap((field) => {
    const value = product.details?.[field.key];
    return value ? [{ ...field, value }] : [];
  });
  const fitDetails = details.filter((field) => field.fit).slice(0, 3);
  const garmentDetails = details.filter((field) => !fitDetails.some(({ key }) => key === field.key));
  const description = product.description.trim() === 'Una pieza de Marianela Vieira.' ? '' : product.description.trim();
  const brief = description.length <= 180 ? description : '';
  const colorHasStock = hasVariants ? (requiresSize ? availableSizes.size > 0 : Boolean(activeVariant)) : product.availableForSale;
  const available = selectedVariant?.available ?? colorHasStock;
  const gallery = product.images?.length ? product.images : [product.image];
  const preferredImage = requestedVariant?.image ?? initialSwatch?.image ?? gallery[0];
  const [selectedImage, setSelectedImage] = useState(preferredImage);
  const displayName = localizedProductName(product.name, language);
  const sharePath = selectedVariant ? variantPath(product, selectedVariant.id) : productPath(product);
  const whatsappUrl = `https://wa.me/${storePhone.replace(/\D/g, '')}`;
  const sizeHelpUrl = `${whatsappUrl}?text=${encodeURIComponent(`Hola, ¿me pueden ayudar con las tallas de ${displayName}? ${siteOrigin + sharePath}`)}`;
  const galleryImages = [...new Set([selectedImage, ...gallery])];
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
    if (hasVariants && selectedSize && !selectVariant(product, selectedSize, swatch.name)) setSelectedSize('');
    setSizeError(false);
    if (swatch.image) setSelectedImage(swatch.image);
  };

  const handleSelectSize = (size: string) => {
    setSelectedSize(size);
    setSizeError(false);
    const image = selectVariant(product, size, selectedColor)?.image;
    if (image) setSelectedImage(image);
  };

  const handleAddToCart = () => {
    if ((requiresSize && !selectedSize) || (hasVariants && !activeVariant)) {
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
      <div className="mx-auto max-w-[560px] px-4 pb-10 pt-3 lg:max-w-none lg:px-0 lg:pb-16 lg:pt-0">
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2 lg:gap-0">
          <ProductGallery product={product} images={galleryImages} displayName={displayName} selectedColor={selectedColor} onSelectImage={setSelectedImage} />

          {/* Info */}
          <div className="flex h-fit w-full min-w-0 flex-col bg-white lg:sticky lg:top-[10.5rem] lg:max-w-[430px] lg:self-start lg:justify-self-center lg:pt-2">
            {product.tag && (
              <div className="mb-2 lg:mb-4">
                <span className="inline-block rounded-full bg-[#1b1714] px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.18em] text-[#f8f1eb]">
                  {product.tag}
                </span>
              </div>
            )}

            <h1 className="mb-1 text-balance font-serif text-[1.75rem] font-light leading-tight tracking-normal text-[#1b1714] lg:text-[2rem]">
              {displayName}
            </h1>

            {reviews && (
              <a href="#resenas" className="my-1 inline-flex w-fit items-center gap-2 text-sm text-ink-700 underline-offset-4 hover:underline">
                <Star size={14} className="fill-blush-400 text-blush-600" aria-hidden="true" />
                {reviews.average.toLocaleString('es-PE', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} de 5 · {reviews.count >= 30 ? '30 reseñas recientes' : reviews.count === 1 ? '1 reseña' : `${reviews.count} reseñas`}
              </a>
            )}
            <div className="mb-2 flex items-center gap-3 border-b border-ink-100 pb-2.5 lg:mb-3 lg:border-b-0 lg:pb-3">
              <div>
                <div className="flex flex-wrap items-baseline gap-x-3">
                  <span className="font-numeric text-2xl font-medium text-[#1b1714]">{formatPrice(price, currency)}</span>
                  {originalPrice && (
                    <del className="font-numeric text-base text-ink-600">{formatPrice(originalPrice, currency)}</del>
                  )}
                </div>
                {savings > 0 && <p className="mt-1 text-sm font-medium text-ink-700">Ahorras {formatPrice(savings, currency)}</p>}
              </div>
              <button
                type="button"
                onClick={() => onToggleWishlist(product.id)}
                className="ml-auto flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#e0d4c8] text-[#1b1714] transition-colors hover:border-[#ba826b] hover:text-[#ba826b] lg:h-8 lg:w-8"
                aria-label={isWishlisted ? 'Quitar de favoritos' : 'Agregar a favoritos'}
              >
                <Heart
                  size={16}
                  strokeWidth={1.7}
                  className={isWishlisted ? 'fill-[#ba826b] text-[#ba826b]' : ''}
                />
              </button>
            </div>

            {brief && <p className="mb-5 text-sm leading-relaxed text-ink-700">{brief}</p>}
            {showSizeInfo && (
              <div className="mb-3 lg:mb-6">
                <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <p className="text-sm font-medium text-ink-900">{translateLabel(language, 'Talla')}</p>
                  <Link to="/pages/guia-de-tallas" className="text-sm text-ink-700 underline underline-offset-4 hover:text-ink-900">
                    {translateLabel(language, 'Guía de tallas')}
                  </Link>
                </div>
                {requiresSize ? (
                  <div className="flex flex-wrap gap-2" role="group" aria-label={translateLabel(language, 'Talla')}>
                    {sizes.map((size) => {
                      const inStock = availableSizes.has(size);
                      const selected = selectedSize === size;
                      return (
                        <button
                          key={size}
                          type="button"
                          disabled={!inStock}
                          aria-label={inStock ? `Seleccionar talla ${size}` : `Talla ${size} no disponible`}
                          aria-pressed={selected}
                          onClick={() => handleSelectSize(size)}
                          className={`min-h-11 min-w-12 max-w-full break-words rounded-sm border px-3 py-2 text-sm font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 ${
                            !inStock ? 'border-ink-200 bg-ink-50 text-ink-500 line-through'
                              : selected ? 'border-ink-900 bg-ink-900 text-white' : 'border-ink-300 bg-white text-ink-900 hover:border-ink-900'
                          }`}
                        >
                          {size}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <a href={sizeHelpUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center text-sm text-ink-700 underline underline-offset-4 hover:text-ink-900">
                    {translateLabel(language, 'Consultar talla por WhatsApp')}
                  </a>
                )}
                {fitDetails.length > 0 && (
                  <dl className="mt-3 space-y-1 border-l border-ink-200 pl-3 text-sm leading-snug text-ink-700">
                    {fitDetails.map(({ key, label, value }) => (
                      <div key={key}><dt className="inline font-medium">{label} · </dt><dd className="inline">{value}</dd></div>
                    ))}
                  </dl>
                )}
                {sizeError && <p role="alert" className="mt-2 text-sm text-[#933629]">Elige una talla y color disponibles.</p>}
              </div>
            )}

            {product.swatches.length > 0 && (
              <div className="mb-3 lg:mb-6">
                <div className="mb-2 flex flex-wrap items-baseline gap-x-2 gap-y-1 lg:mb-4">
                  <p className="text-sm font-medium text-ink-900">{translateLabel(language, 'Color')}</p>
                  <span aria-hidden="true" className="text-sm text-ink-500">·</span>
                  <p className="text-sm text-ink-700">{selectedColor}</p>
                </div>
                <div className="grid w-full max-w-[13rem] grid-cols-4 gap-1.5 lg:max-w-[20rem] lg:gap-0">
                  {(showAllColors ? product.swatches : product.swatches.slice(0, 8)).map((swatch) => (
                    <button
                      key={swatch.name}
                      type="button"
                      aria-label={swatch.name}
                      aria-pressed={selectedColor === swatch.name}
                      onClick={() => handleSelectColor(swatch)}
                      className={`relative aspect-square overflow-hidden rounded-sm border bg-cover bg-center transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 lg:rounded-none ${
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
                      className="aspect-square rounded-sm border border-[#1b1714] bg-[#1b1714] text-sm font-medium text-white transition-colors hover:bg-[#242424] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 lg:rounded-none"
                      aria-label={`Mostrar ${product.swatches.length - 8} colores más`}
                    >
                      +{product.swatches.length - 8}
                    </button>
                  )}
                </div>
              </div>
            )}

            {available !== undefined && <p className="mb-2 text-sm text-ink-700" aria-live="polite">{available ? 'Disponible' : 'Agotado'}</p>}
            <div className="mb-4 lg:mb-6">
              <button
                type="button"
                onClick={handleAddToCart}
                disabled={available === false}
                className="min-h-12 w-full rounded-sm bg-[#1b1714] px-3 py-3 text-sm font-medium uppercase tracking-[0.16em] text-[#f8f3ef] transition-colors hover:bg-ink-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 disabled:cursor-not-allowed disabled:bg-ink-100 disabled:text-ink-600 lg:py-4"
              >
                {translateLabel(language, 'Agregar al carrito')}
              </button>
            </div>

            <div className="mb-5 border-y border-ink-100 py-3.5 lg:mb-6">
              <PaymentTrust />
              <ul className="mt-3 space-y-2 text-sm leading-snug text-ink-700">
                <li className="flex gap-2">
                  <Truck size={16} strokeWidth={1.5} className="mt-0.5 shrink-0" aria-hidden="true" />
                  <div>
                    <Link to={shippingPolicyPath} className="font-medium underline underline-offset-4">Envíos a todo el Perú</Link>
                    <p>Gratis en Lima Metropolitana desde S/ {freeLimaShippingMinimum}, según condiciones.</p>
                    <p className="mt-1">Preparamos tu pedido dentro de {prepaidPreparationBusinessHours} horas hábiles tras confirmar el pago en línea. La entrega depende del courier y destino.</p>
                  </div>
                </li>
                <li className="flex gap-2">
                  <PackageCheck size={16} strokeWidth={1.5} className="mt-0.5 shrink-0" aria-hidden="true" />
                  <Link to={returnsPolicyPath} className="underline underline-offset-4">Cambios y devoluciones en Perú hasta {domesticReturnDays} días calendario, según condiciones.</Link>
                </li>
                <li className="flex gap-2">
                  <MessageCircle size={16} strokeWidth={1.5} className="mt-0.5 shrink-0" aria-hidden="true" />
                  <a href={showSizeInfo ? sizeHelpUrl : whatsappUrl} target="_blank" rel="noreferrer" className="underline underline-offset-4">
                    Asesoría personalizada por WhatsApp
                  </a>
                </li>
              </ul>
            </div>

            {(garmentDetails.length > 0 || (!showSizeInfo && fitDetails.length > 0)) && (
              <section className="mb-5" aria-label="Detalles de la prenda">
                <h2 className="mb-2 font-serif text-xl text-ink-900">Detalles de la prenda</h2>
                <dl className="divide-y divide-ink-100 border-y border-ink-100 text-sm text-ink-700">
                  {(showSizeInfo ? garmentDetails : details).map(({ key, label, value }) => (
                    <div key={key} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-4 py-2.5">
                      <dt className="font-medium">{label}</dt><dd className="break-words">{value}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}

            <div className="mb-8 border-t border-[#e3d8ce]">
              {[
                ...(!brief && description ? [{ key: 'description' as const, label: 'Descripción', value: description }] : []),
                ...(product.material ? [{ key: 'material' as const, label: 'Materiales', value: product.material }] : []),
                { key: 'care' as const, label: 'Instrucciones de cuidado', value: product.care ?? 'Sigue las instrucciones de cuidado indicadas en la etiqueta de la prenda.' },
              ].map((item) => {
                const isOpen = openInfo === item.key;
                return (
                  <div key={item.key} className="border-b border-[#e3d8ce]">
                    <button
                      type="button"
                      onClick={() => setOpenInfo(isOpen ? null : item.key)}
                      className="flex min-h-12 w-full items-center justify-between gap-3 py-3 text-left text-base font-medium text-ink-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink-900"
                      aria-expanded={isOpen}
                    >
                      {item.label}
                      <span aria-hidden="true" className="text-xl font-light leading-none">{isOpen ? '−' : '+'}</span>
                    </button>
                    {isOpen && (
                      <p className="whitespace-pre-line break-words pb-4 text-base leading-relaxed text-ink-800">
                        {item.value}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-x-4 text-sm">
              <Link to={productCategoryPath(product)} className="underline underline-offset-4">Ver más de {product.category}</Link>
              <ProductShare key={sharePath} title={displayName} url={siteOrigin + sharePath} language={language} />
            </div>
          </div>
        </div>
      </div>
      <ProductReviews key={product.id} product={product} onSummary={setReviewSummary} />
      {related.length > 0 && (
        <section aria-labelledby="related-products-title" className="mx-auto max-w-6xl border-t border-ink-200 px-5 py-10 md:px-10">
          <h2 id="related-products-title" className="mb-5 font-serif text-3xl text-ink-900">También te puede interesar</h2>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:gap-6 md:grid-cols-4">
            {related.map((item) => {
              const title = localizedProductName(item.name, language);
              const variant = item.variants?.find((entry) => entry.available && entry.price === item.price);
              const previous = variant ? variantOriginalPrice(variant) : item.variants?.length ? undefined : item.originalPrice;
              return (
                <li key={item.id}>
                  <Link to={productPath(item)} className="group block text-ink-900 focus-visible:outline focus-visible:outline-offset-4">
                    <div className="aspect-[4/5] overflow-hidden bg-sand-50">
                      <img src={optimizeImageUrl(item.image, 480)} alt={item.imageAlt?.[item.image] || title} loading="lazy" decoding="async" width={480} height={600} className="h-full w-full object-cover transition-opacity group-hover:opacity-85" />
                    </div>
                    <h3 className="mt-3 font-serif text-lg leading-tight">{title}</h3>
                    <p className="mt-1 flex flex-wrap gap-x-2 text-sm">
                      <span>{formatPrice(item.price, currency)}</span>
                      {previous && <del className="text-ink-600">{formatPrice(previous, currency)}</del>}
                    </p>
                    <p className="mt-1 text-xs text-ink-600">Disponible</p>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
