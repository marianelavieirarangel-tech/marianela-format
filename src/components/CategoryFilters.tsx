import { ChevronDown, SlidersHorizontal } from 'lucide-react';
import { useMemo } from 'react';
import type { Product } from '@/data/catalog';
import { catalogFilterOptions, type CatalogFilters } from '@/lib/catalog-filters';
import type { CurrencyCode } from '@/lib/currency';
import { translateLabel, type LanguageCode } from '@/lib/language';

type Props = {
  products: Product[];
  filters: CatalogFilters;
  currency: CurrencyCode;
  language: LanguageCode;
  invalidPrice: boolean;
  open: boolean;
  onToggle: (open: boolean) => void;
  onChange: (filters: CatalogFilters) => void;
};

const fieldClass = 'min-h-11 w-full rounded-sm border border-ink-200 bg-white px-3 py-2.5 text-sm text-ink-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-700 lg:min-h-0';

export default function CategoryFilters({ products, filters, currency, language, invalidPrice, open, onToggle, onChange }: Props) {
  const label = (text: string) => translateLabel(language, text);
  const groups = useMemo(() => [
    { legend: 'Talla', options: catalogFilterOptions(products, 'size'), field: 'sizes' },
    { legend: 'Color', options: catalogFilterOptions(products, 'color'), field: 'colors' },
  ] as const, [products]);
  const selected = Number(filters.stock !== 'all') + filters.sizes.length + filters.colors.length + Number(Boolean(filters.minPrice || filters.maxPrice));

  return (
    <details open={open} onToggle={(event) => { if (event.currentTarget.open !== open) onToggle(event.currentTarget.open); }} className="group">
      <summary className="flex min-h-12 w-[calc(54%-0.25rem)] cursor-pointer list-none items-center gap-1.5 rounded-sm border border-ink-200 bg-white px-2.5 py-1.5 text-[13px] font-medium leading-tight text-ink-900 lg:min-h-11 lg:w-full lg:gap-2 lg:px-3 lg:py-2 lg:text-xs lg:leading-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink-700 [&::-webkit-details-marker]:hidden">
        <SlidersHorizontal size={15} aria-hidden="true" className="shrink-0" />
        <span>{label('Filtros de producto')}{selected > 0 ? ` (${selected})` : ''}</span>
        <ChevronDown size={15} aria-hidden="true" className="ml-auto shrink-0 transition-transform group-open:rotate-180" />
      </summary>
      <div className="mt-2 grid gap-4 rounded-sm border border-ink-200 bg-white p-3 sm:grid-cols-2 lg:grid-cols-1">
        {groups.map(({ field, legend, options }) => options.length > 0 && (
          <fieldset key={field} className="min-w-0">
            <legend className="mb-1 text-xs font-medium text-ink-900">{label(legend)}</legend>
            <div className="max-h-40 overflow-auto">
              {options.map(({ key, label: option }) => (
                <label key={key} className="flex min-h-11 cursor-pointer items-center gap-2 break-words text-sm text-ink-800 lg:min-h-8">
                  <input
                    type="checkbox"
                    checked={filters[field].includes(key)}
                    onChange={(event) => onChange({ ...filters, [field]: event.target.checked ? [...filters[field], key] : filters[field].filter((value) => value !== key) })}
                    className="h-4 w-4 shrink-0 accent-ink-900"
                  />
                  <span className="min-w-0">{option}</span>
                </label>
              ))}
            </div>
          </fieldset>
        ))}

        <label className="block text-xs font-medium text-ink-900">
          <span className="mb-1.5 block">{label('Disponibilidad')}</span>
          <select value={filters.stock} onChange={(event) => onChange({ ...filters, stock: event.target.value as CatalogFilters['stock'] })} className={fieldClass}>
            <option value="all">{label('Todas')}</option>
            <option value="available">{label('En stock')}</option>
            <option value="unavailable">{label('Agotadas')}</option>
          </select>
        </label>

        <fieldset className="min-w-0">
          <legend className="mb-1.5 text-xs font-medium text-ink-900">{label('Rango de precios')} ({currency})</legend>
          <div className="grid grid-cols-2 gap-2">
            {(['minPrice', 'maxPrice'] as const).map((field) => (
              <label key={field} className="min-w-0 text-xs text-ink-800">
                {label(field === 'minPrice' ? 'Mínimo' : 'Máximo')}
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  value={filters[field]}
                  onChange={(event) => onChange({ ...filters, [field]: event.target.value })}
                  aria-invalid={invalidPrice || undefined}
                  className={`${fieldClass} mt-1`}
                />
              </label>
            ))}
          </div>
          {invalidPrice && <p role="alert" className="mt-2 text-xs text-[#933629]">{label('Verifica el rango de precios.')}</p>}
        </fieldset>
      </div>
    </details>
  );
}
