import { useEffect, useRef, useState } from 'react';
import type { Product } from '@/data/catalog';
import { optimizeImageUrl, responsiveImage } from '@/lib/images';

type Props = {
  product: Product;
  images: string[];
  displayName: string;
  selectedColor: string;
  onSelectImage: (image: string) => void;
};

export default function ProductGallery({ product, images, displayName, selectedColor, onSelectImage }: Props) {
  const track = useRef<HTMLDivElement>(null);
  const [visibleIndex, setVisibleIndex] = useState(0);
  const mainImage = images[0];

  useEffect(() => {
    track.current?.scrollTo({ left: 0, behavior: 'instant' });
    setVisibleIndex(0);
  }, [mainImage, product.id]);

  function goToImage(index: number) {
    const gallery = track.current;
    if (gallery) gallery.scrollTo({ left: index * gallery.clientWidth });
  }

  return (
    <div className="min-w-0">
      <div
        ref={track}
        className="grid auto-cols-[100%] snap-x snap-mandatory grid-flow-col overflow-x-auto rounded-sm bg-[#f6f2ed] [scrollbar-width:none] motion-safe:scroll-smooth lg:snap-none lg:auto-cols-auto lg:grid-flow-row lg:grid-cols-2 lg:overflow-visible lg:rounded-none lg:bg-white"
        role="group"
        aria-label="Galería de imágenes"
        onScroll={(event) => {
          const { scrollLeft, clientWidth } = event.currentTarget;
          if (clientWidth) setVisibleIndex(Math.max(0, Math.min(images.length - 1, Math.round(scrollLeft / clientWidth))));
        }}
      >
        {images.map((image, index) => {
          const colorInImage = product.swatches.find((swatch) => swatch.name === selectedColor && swatch.image === image)?.name;
          const alt = product.imageAlt?.[image] || (index === 0
            ? [displayName, colorInImage].filter(Boolean).join(', ')
            : `${displayName}, vista ${index + 1}`);
          return (
            <button
              key={image}
              type="button"
              onClick={() => onSelectImage(image)}
              className={`group relative h-[clamp(185px,37svh,315px)] snap-start overflow-hidden focus-visible:z-10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink-900 lg:h-auto ${
                index === 0 ? 'lg:col-span-2 lg:aspect-[3/4]' : index === 3 ? 'lg:col-span-2 lg:aspect-square' : 'lg:aspect-[1.08]'
              }`}
              aria-label={`Ver imagen ${index + 1}`}
            >
              <img
                width={product.imageDimensions?.[image]?.width}
                height={product.imageDimensions?.[image]?.height}
                src={optimizeImageUrl(image, 960)}
                srcSet={responsiveImage(image, [360, 540, 800, 1200, 1600])}
                sizes={index === 0 ? '(min-width: 1024px) 50vw, (min-width: 640px) 560px, 100vw' : '(min-width: 1024px) 25vw, (min-width: 640px) 560px, 100vw'}
                alt={alt}
                className={`block h-full w-full object-contain lg:transition-transform lg:duration-500 lg:group-hover:scale-[1.02] ${index === 0 ? 'lg:object-top' : 'lg:object-cover'}`}
                loading={index === 0 ? 'eager' : 'lazy'}
                {...{ fetchpriority: index === 0 ? 'high' : 'auto' }}
                decoding="async"
              />
            </button>
          );
        })}
      </div>
      {images.length > 1 && (
        <div className="mt-2 flex gap-2 overflow-x-auto p-0.5 [scrollbar-width:thin] lg:hidden" role="group" aria-label="Miniaturas del producto">
          {images.map((image, index) => (
            <button
              key={image}
              type="button"
              aria-label={`Mostrar foto ${index + 1}`}
              aria-pressed={visibleIndex === index}
              onClick={() => goToImage(index)}
              className={`h-11 w-11 shrink-0 overflow-hidden rounded-sm border bg-[#f6f2ed] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink-900 ${visibleIndex === index ? 'border-ink-900' : 'border-ink-200'}`}
            >
              <img src={optimizeImageUrl(image, 100)} alt="" className="h-full w-full object-cover" width={44} height={44} loading="lazy" decoding="async" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
