import { findReviewBuyer, logoutReviewAccount, reviewOrigin, reviewSession, ReviewSessionExpired } from '../_lib/review-account.js';
import { createProductReview, listProductReviews, reviewProductId, reviewsReady } from '../_lib/review-store.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!reviewsReady) return res.status(404).end();
  if (req.method === 'GET') {
    const product = reviewProductId(new URL(req.url, reviewOrigin).searchParams.get('product'));
    if (!product) return res.status(400).json({ error: 'Producto inválido.' });
    try {
      const reviews = await listProductReviews(product);
      res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=120');
      return res.status(200).json({ reviews });
    } catch {
      console.error('Shopify could not load product reviews.');
      return res.status(503).json({ error: 'Las reseñas no están disponibles en este momento.' });
    }
  }

  if (req.method !== 'POST') return res.status(405).end();
  if (req.headers.origin !== reviewOrigin) return res.status(403).end();

  const product = reviewProductId(req.body?.product);
  const rating = req.body?.rating;
  const body = typeof req.body?.body === 'string' ? req.body.body.trim() : '';
  if (!product || !Number.isInteger(rating) || rating < 1 || rating > 5 || body.length < 5 || body.length > 1000) {
    return res.status(400).json({ error: 'Elige de 1 a 5 estrellas y escribe entre 5 y 1.000 caracteres.' });
  }

  const token = reviewSession(req);
  if (!token) return res.status(401).json({ error: 'Inicia sesión con tu cuenta de Shopify para enviar la reseña.' });
  try {
    const buyer = await findReviewBuyer(token, product);
    if (!buyer) return res.status(403).json({ error: 'Para reseñar esta prenda, necesitas un pedido pagado en esta cuenta.' });
    if (!await createProductReview(product, buyer, rating, body)) {
      return res.status(409).json({ error: 'Ya enviaste una reseña de este producto.' });
    }
    return res.status(201).json({ status: 'pending' });
  } catch (error) {
    if (error instanceof ReviewSessionExpired) {
      logoutReviewAccount(res);
      return res.status(401).json({ error: 'Tu sesión venció. Vuelve a entrar con tu cuenta de Shopify.' });
    }
    console.error('Shopify could not verify or save a product review.');
    return res.status(503).json({ error: 'No pudimos guardar la reseña en este momento. Inténtalo de nuevo.' });
  }
}
