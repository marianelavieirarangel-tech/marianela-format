import { Star } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import type { Product } from '@/data/catalog';
import { productPath } from '@/lib/seo';
import { getShopifyAccountLoginUrl } from '@/lib/shopify';

type Review = {
  id: string;
  date: string;
  author: string;
  rating: number;
  body: string;
};

export type ReviewSummary = { productId: string; count: number; average: number };

const ratings = [1, 2, 3, 4, 5];
const sessionPath = '/api/shopify/review-login';
const reviewsPath = '/api/shopify/reviews';
const formatDate = new Intl.DateTimeFormat('es-PE', { dateStyle: 'medium', timeZone: 'America/Lima' });

export default function ProductReviews({ product, onSummary }: { product: Product; onSummary: (summary: ReviewSummary) => void }) {
  const [reviews, setReviews] = useState<Review[] | null>(null);
  const [signedIn, setSignedIn] = useState(false);
  const [rating, setRating] = useState(0);
  const [body, setBody] = useState('');
  const [pending, setPending] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      const response = await fetch(`${reviewsPath}?product=${encodeURIComponent(product.id)}`, { signal: controller.signal });
      if (!response.ok) return;
      const publicData = await response.json() as { reviews: Review[] };
      setReviews(publicData.reviews);
      const count = publicData.reviews.length;
      const average = count ? publicData.reviews.reduce((total, review) => total + review.rating, 0) / count : 0;
      onSummary({ productId: product.id, count, average });

      const session = await fetch(sessionPath + '?session=1', { signal: controller.signal });
      if (session.ok) setSignedIn(Boolean((await session.json()).signedIn));
      if (new URLSearchParams(window.location.search).get('resenas') === 'acceso') {
        setError('No pudimos iniciar sesión. Inténtalo de nuevo.');
      }
    };
    load().catch(() => {});
    return () => controller.abort();
  }, [product.id, onSummary]);

  const ready = reviews !== null;
  useEffect(() => {
    if (ready && window.location.hash === '#resenas') {
      document.getElementById('resenas')?.scrollIntoView({ block: 'start' });
    }
  }, [ready]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending || !rating || body.trim().length < 5) return;
    setPending(true);
    setError('');
    try {
      const response = await fetch(reviewsPath, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ product: product.id, rating, body }),
      });
      if (response.status === 401) setSignedIn(false);
      if (!response.ok) {
        const message = await response.json().catch(() => null) as { error?: string } | null;
        setError(message?.error || 'No pudimos guardar tu reseña. Inténtalo de nuevo.');
        return;
      }
      setSubmitted(true);
    } catch {
      setError('No pudimos guardar tu reseña. Inténtalo de nuevo.');
    } finally {
      setPending(false);
    }
  };

  const signOut = async () => {
    setError('');
    try {
      const response = await fetch(sessionPath, { method: 'DELETE' });
      if (!response.ok) throw new Error();
      setSignedIn(false);
      setSubmitted(false);
      setBody('');
      setRating(0);
    } catch {
      setError('No pudimos cerrar esta sesión. Inténtalo de nuevo.');
    }
  };

  if (reviews === null) return null;
  const loginUrl = `${sessionPath}?returnTo=${encodeURIComponent(productPath(product))}`;

  return (
    <section id="resenas" aria-labelledby="titulo-resenas" className="mx-auto max-w-6xl scroll-mt-32 border-t border-ink-200 px-5 py-10 md:px-10">
      <h2 id="titulo-resenas" className="font-serif text-3xl text-ink-900">Reseñas</h2>
      {reviews.length > 0 && (
        <ul className="mt-5 space-y-5">
          {reviews.map((review) => (
            <li key={review.id} className="border-b border-ink-200 pb-5">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <p className="text-sm font-medium text-ink-900">{review.author}</p>
                <p className="text-xs text-ink-600">Compra verificada</p>
                <time dateTime={review.date} className="text-xs text-ink-600">{formatDate.format(new Date(review.date))}</time>
              </div>
              <div className="mt-2 flex gap-1 text-ink-800" aria-label={`${review.rating} de 5 estrellas`}>
                {ratings.map((value) => <Star key={value} size={15} aria-hidden="true" fill={value <= review.rating ? 'currentColor' : 'none'} />)}
              </div>
              <p className="mt-2 whitespace-pre-wrap break-words text-sm text-ink-700">{review.body}</p>
            </li>
          ))}
        </ul>
      )}
      {signedIn ? (
        <>
          <div className="mt-5 flex flex-wrap gap-4 text-sm">
            <a href={getShopifyAccountLoginUrl()} className="underline underline-offset-4">Mis pedidos en Shopify</a>
            <button type="button" className="underline underline-offset-4" onClick={signOut}>Cerrar sesión de reseñas</button>
          </div>
          {submitted ? (
            <p role="status" className="mt-5 text-sm text-ink-700">Tu reseña se envió y está pendiente de publicación.</p>
          ) : (
            <form onSubmit={submit} className="mt-5 max-w-xl space-y-4">
              <fieldset>
                <legend className="mb-1 text-sm font-medium">Calificación</legend>
                <div className="flex gap-1">
                  {ratings.map((value) => (
                    <label key={value} className="cursor-pointer">
                      <input required type="radio" className="peer sr-only" name="rating" value={value} checked={rating === value}
                        onChange={() => setRating(value)} aria-label={`${value} ${value === 1 ? 'estrella' : 'estrellas'}`} />
                      <span className="grid h-10 w-10 place-items-center rounded-sm peer-focus-visible:ring-2 peer-focus-visible:ring-ink-900">
                        <Star size={22} aria-hidden="true" fill={value <= rating ? 'currentColor' : 'none'} />
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <label className="block text-sm font-medium">
                Tu reseña
                <textarea value={body} onChange={(event) => setBody(event.target.value)} minLength={5} maxLength={1000} required rows={4}
                  className="mt-2 block w-full rounded-sm border border-ink-300 p-3 text-sm font-normal" />
              </label>
              <p className="text-xs text-ink-600">Cuando se publique, aparecerá con tu primer nombre y la etiqueta Compra verificada.</p>
              <button type="submit" disabled={pending} className="rounded-sm bg-ink-900 px-5 py-3 text-sm text-white disabled:opacity-60">
                {pending ? 'Enviando…' : 'Enviar reseña'}
              </button>
            </form>
          )}
        </>
      ) : (
        <a href={loginUrl} className="mt-5 inline-block rounded-sm bg-ink-900 px-5 py-3 text-sm text-white">
          Iniciar sesión con Shopify para escribir una reseña
        </a>
      )}
      {error && <p role="alert" className="mt-4 text-sm text-red-800">{error}</p>}
    </section>
  );
}
