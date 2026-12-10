import { readFile } from 'node:fs/promises';
import { getCatalog } from './api/shopify/products.js';
import { storefrontResponse } from './entry-server.js';

const origin = 'https://www.marianelavieira.com';
const template = readFile(new URL('./template.html', import.meta.url), 'utf8');

export default async function handler(req, res) {
  const url = new URL(req.url, origin);
  if (process.env.VERCEL_ENV === 'preview') res.setHeader('X-Robots-Tag', 'noindex');
  const routedPath = url.searchParams.get('__route');
  if (url.pathname === '/storefront' && routedPath?.startsWith('/') && !routedPath.startsWith('//')) {
    url.pathname = routedPath;
    url.searchParams.delete('__route');
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    res.statusCode = 405;
    return res.end();
  }

  try {
    const result = storefrontResponse(url, await getCatalog(), await template, process.env.GOOGLE_SITE_VERIFICATION);
    if (result.location) {
      res.setHeader('Location', result.location);
      res.statusCode = result.status;
      return res.end();
    }
    res.setHeader('Content-Type', result.contentType);
    res.setHeader('Cache-Control', result.status === 200 && !url.search ? 'public, max-age=0, s-maxage=60' : 'no-store');
    if (result.status === 404) res.setHeader('X-Robots-Tag', 'noindex, follow');
    if (url.pathname === '/merchant-feed.xml') res.setHeader('X-Robots-Tag', 'noindex');
    res.statusCode = result.status;
    return res.end(req.method === 'HEAD' ? undefined : result.body);
  } catch (error) {
    console.error('Storefront rendering failed:', error.message);
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Retry-After', '60');
    res.statusCode = 503;
    return res.end('<!doctype html><html lang="es"><title>Tienda temporalmente no disponible</title><h1>Tienda temporalmente no disponible</h1><p>Vuelve a intentarlo en unos minutos.</p></html>');
  }
}
