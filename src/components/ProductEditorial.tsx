import { useId, type ReactNode } from 'react';
import { CircleDot, Feather, Grid3X3, Layers, Minus, MoveHorizontal, Plus, Scissors, Shirt } from 'lucide-react';
import type { ProductEditorialContent } from '@/lib/product-editorial';

const featureIcons = {
  fabric: Grid3X3,
  lining: Layers,
  comfort: Feather,
  stretch: MoveHorizontal,
  craftsmanship: Scissors,
  fit: Shirt,
  coverage: Layers,
  cups_and_support: CircleDot,
} as const;

function ProductDisclosure({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="group">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-sm py-2 font-serif text-xl font-medium text-ink-900 transition-colors hover:text-blush-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 [&::-webkit-details-marker]:hidden">
        {title}
        <Plus size={15} strokeWidth={1.35} className="shrink-0 text-ink-600 group-open:hidden" aria-hidden="true" />
        <Minus size={15} strokeWidth={1.35} className="hidden shrink-0 text-ink-600 group-open:block" aria-hidden="true" />
      </summary>
      <div className="pb-4 pt-1 text-[0.9375rem] leading-relaxed text-ink-700">{children}</div>
    </details>
  );
}

export default function ProductEditorial({ content }: { content: ProductEditorialContent }) {
  const headingId = useId();
  const { heading, intro, features, description, technical, material, care } = content;
  const hasDesign = description.length > 0 || technical.length > 0;
  const hasSpecifications = Boolean(material) || care.length > 0;
  const hasEditorial = Boolean(intro) || features.length > 0 || hasDesign;
  if (!hasEditorial && !hasSpecifications) return null;
  const showHeading = hasEditorial || Boolean(heading);

  return (
    <section aria-labelledby={headingId} className="mb-8 mt-3 min-w-0 lg:mb-10 lg:mt-5">
      {showHeading ? (
        <header>
          <div aria-hidden="true" className="mb-4 h-px w-7 bg-sand-500/70 lg:mb-5" />
          <h2 id={headingId} className="text-balance break-words font-serif text-[2.3rem] font-normal leading-[1.06] tracking-tight text-ink-900 lg:text-[2.65rem]">
            {heading || 'Sobre la prenda'}
          </h2>
          {intro && (
            <p className="mt-3 max-w-[35ch] whitespace-pre-line break-words font-serif text-[1.4rem] leading-[1.3] text-ink-700 lg:mt-4 lg:text-[1.55rem]">
              {intro}
            </p>
          )}
        </header>
      ) : (
        <h2 id={headingId} className="sr-only">Sobre la prenda</h2>
      )}

      {features.length > 0 && (
        <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-5 min-[400px]:gap-x-7 lg:mt-7">
          {features.map(({ key, label, value }) => {
            const Icon = featureIcons[key];
            const fullLining = key === 'lining' ? /^completamente forrad[oa] con (.+)$/i.exec(value) : null;
            const title = key === 'fabric' ? value : fullLining ? 'Forro completo' : label;
            const detail = key === 'fabric' ? undefined : fullLining
              ? /^forro brasileñ[oa]$/i.test(fullLining[1]) ? 'De origen brasileño' : fullLining[1].replace(/^./u, (first) => first.toUpperCase())
              : value;
            return (
              <li key={key} className="flex min-w-0 items-start gap-2.5">
                <Icon size={17} strokeWidth={1.35} className="mt-[3px] shrink-0 text-sand-600" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="break-words text-sm font-medium leading-snug text-ink-900">{title}</p>
                  {detail && <p className="mt-1 break-words text-sm leading-snug text-ink-700">{detail}</p>}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {(hasDesign || hasSpecifications) && (
        <div className={showHeading ? 'mt-7 border-t border-ink-200/80 pt-2 lg:mt-8' : ''}>
          {hasDesign && (
            <ProductDisclosure title="Detalles de diseño">
              {description.length > 0 && <p className="break-words">{description.join(' ')}</p>}
              {technical.length > 0 && (
                <dl className={description.length ? 'mt-4 space-y-2' : 'space-y-2'}>
                  {technical.map(({ key, label, value }) => (
                    <div key={key} className="break-words">
                      <dt className="inline font-medium text-ink-900">{label}. </dt>
                      <dd className="inline">{value}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </ProductDisclosure>
          )}
          {hasSpecifications && (
            <ProductDisclosure title={material && care.length ? 'Composición y cuidados' : material ? 'Composición' : 'Cuidados'}>
              {material && <p className="break-words">{material}</p>}
              {care.length === 1 && <p className={material ? 'mt-3 break-words' : 'break-words'}>{care[0]}</p>}
              {care.length > 1 && (
                <ul className={`list-disc space-y-1 break-words pl-4${material ? ' mt-3' : ''}`}>
                  {care.map((instruction) => <li key={instruction}>{instruction}</li>)}
                </ul>
              )}
            </ProductDisclosure>
          )}
        </div>
      )}
    </section>
  );
}
