import { finishReviewLogin, reviewAccountsReady, reviewOrigin } from '../_lib/review-account.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Referrer-Policy', 'no-referrer');
  if (req.method !== 'GET') return res.status(405).end();
  if (!reviewAccountsReady) return res.status(404).end();
  const params = new URL(req.url, reviewOrigin).searchParams;
  res.setHeader('Location', await finishReviewLogin(req, res, params));
  return res.status(303).end();
}
