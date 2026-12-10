import { useEffect, useState } from 'react';
import { X, Search as SearchIcon } from 'lucide-react';
import { formatProductName, type Product } from '@/data/catalog';
import { formatPrice, type CurrencyCode } from '@/lib/currency';
import { optimizeImageUrl } from '@/lib/images';

type Props = {
  products: Product[];
  open: boolean;
  currency: CurrencyCode;
  onClose: () => void;
  onSelect: (product: Product) => void;
  loading?: boolean;
  error?: boolean;
};

const searchText = (value: string) => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase('es').trim();

export default function SearchOverlay({ products, open, currency, onClose, onSelect, loading, error }: Props) {
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(16);

  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = '';
      };
    }
  }, [open]);

  useEffect(() => {
    if (!open) setQuery('');
  }, [open]);

  const terms = searchText(query).split(/\s+/).filter(Boolean);
  const results = terms.length
    ? products.filter((product) => {
      const haystack = searchText([product.name, product.category, ...(product.collections?.map(({ title }) => title) ?? [])].join(' '));
      return terms.every((term) => haystack.includes(term));
    })
    : products.slice(0, 4);

  const suggestions = [...new Set(products.filter((product) => product.availableForSale !== false).map((product) => product.category))].slice(0, 5);

  return (
    <div className={`fixed inset-0 z-[1100] ${open ? 'visible' : 'invisible'}`}>
      <div
        className={`absolute inset-0 bg-ink-900/50 backdrop-blur-sm transition-opacity duration-500 ${
          open ? 'opacity-100' : 'opacity-0'
        }`}
        onClick={onClose}
      />

      <div
        className={`absolute top-0 inset-x-0 max-h-[100dvh] overflow-y-auto bg-sand-50 shadow-2xl transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          open ? 'translate-y-0' : '-translate-y-full'
        }`}
      >
        <div className="mx-auto max-w-3xl px-6 py-8 lg:py-10">
          <div className="flex items-center justify-between mb-6">
            <h2 className="font-serif text-xl tracking-widest text-ink-900">Buscar</h2>
            <button onClick={onClose} aria-label="Cerrar">
              <X size={22} strokeWidth={1.5} className="text-ink-700 hover:text-blush-500 transition-colors" />
            </button>
          </div>

          {/* Input */}
          <div className="relative border-b-2 border-ink-800 pb-4 mb-6">
            <SearchIcon size={22} strokeWidth={1.5} className="absolute left-0 bottom-5 text-ink-500" />
            <input
              autoFocus={open}
              type="text"
              value={query}
              onChange={(e) => { setQuery(e.target.value); setLimit(16); }}
              placeholder="¿Qué estás buscando?"
              className="w-full pl-9 text-lg font-light text-ink-900 placeholder-ink-400 focus:outline-none bg-transparent"
            />
          </div>

          {/* Suggestions */}
          {!query && suggestions.length > 0 && (
            <div className="mb-6">
              <p className="text-[11px] uppercase tracking-widest text-ink-400 mb-3">Sugerencias</p>
              <div className="flex flex-wrap gap-2">
                {suggestions.map((s) => (
                  <button
                    key={s}
                    onClick={() => setQuery(s)}
                    className="px-4 py-2 text-xs tracking-wide border border-ink-200 text-ink-600 hover:border-ink-800 hover:text-ink-900 transition-colors"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Results */}
          <div>
            <p className="text-[11px] uppercase tracking-widest text-ink-400 mb-4">
              {query ? `${results.length} resultado(s)` : 'Destacados'}
            </p>
            {loading || error ? (
              <p role="status" className="py-8 text-center text-sm text-ink-600">
                {error ? 'No se pudo cargar el catálogo. Cierra el buscador para volver a intentar.' : 'Cargando catálogo…'}
              </p>
            ) : results.length === 0 ? (
              <p className="text-ink-500 text-sm font-light py-8 text-center">
                No encontramos resultados para "{query}".
              </p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {results.slice(0, limit).map((p) => (
                  <button
                    key={p.id}
                    onClick={() => onSelect(p)}
                    className="group text-left"
                  >
                    <div className="aspect-[3/4] bg-ink-100 overflow-hidden mb-2">
                      <img
                        src={optimizeImageUrl(p.image, 560)}
                        alt={formatProductName(p.name)}
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                        loading="lazy"
                      />
                    </div>
                    <h3 className="font-serif text-sm text-ink-900 leading-tight">{formatProductName(p.name)}</h3>
                    <p className="font-numeric text-xs text-ink-500 mt-0.5">{formatPrice(p.price, currency)}</p>
                  </button>
                ))}
              </div>
            )}
            {!loading && !error && results.length > limit && <button type="button" className="mt-4 underline underline-offset-4" onClick={() => setLimit(limit + 16)}>Ver más resultados</button>}
          </div>
        </div>
      </div>
    </div>
  );
}
