import { logoutReviewAccount, reviewAccountsReady, reviewOrigin, reviewReturnPath, reviewSession, startReviewLogin } from '../_lib/review-account.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const params = new URL(req.url, reviewOrigin).searchParams;
  if (req.method === 'DELETE' && req.headers.origin === reviewOrigin) {
    logoutReviewAccount(res);
    return res.status(204).end();
  }
  if (req.method !== 'GET') return res.status(405).end();
  if (params.get('session') === '1') return res.status(200).json({ signedIn: Boolean(reviewSession(req)) });

  if (!reviewAccountsReady) return res.status(404).end();
  const returnPath = reviewReturnPath(params.get('returnTo'));
  let location;
  try {
    location = await startReviewLogin(res, returnPath);
  } catch {
    location = returnPath + '?resenas=acceso#resenas';
  }
  res.setHeader('Location', location);
  return res.status(302).end();
}
