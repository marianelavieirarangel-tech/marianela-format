import { readFile } from 'node:fs/promises';
import { getCatalog, getRedirects } from './api/shopify/products.js';
import { storefrontResponse } from './entry-server.js';

const origin = 'https://www.marianelavieira.com';
const template = readFile(new URL('./template.html', import.meta.url), 'utf8');

export default async function handler(req, res) {
  const url = new URL(req.url, origin);
  if (process.env.VERCEL_ENV === 'preview') res.setHeader('X-Robots-Tag', 'noindex');
  const routedPath = url.searchParams.get('__route');
  if (url.pathname === '/storefront' && routedPath?.startsWith('/') && !routedPath.startsWith('//')) {
    url.pathname = routedPath;
  }
  if (routedPath !== null) url.searchParams.delete('__route');
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    res.statusCode = 405;
    return res.end();
  }

  try {
    const catalog = await getCatalog();
    const html = await template;
    let result = storefrontResponse(url, catalog, html, process.env.GOOGLE_SITE_VERIFICATION);
    if (result.status === 404 && /^\/products?\/[a-z0-9-]+\/?$/.test(url.pathname)) {
      const redirects = await getRedirects().catch(() => null);
      const oldHandle = url.pathname.replace(/^\/products?\//, '').replace(/\/$/, '');
      const target = redirects?.get(`/products/${oldHandle}`) || redirects?.get(`/product/${oldHandle}`);
      if (target && /^\/products?\/[a-z0-9-]+\/?$/.test(target)) {
        const newHandle = target.replace(/^\/products?\//, '').replace(/\/$/, '');
        const product = catalog.products.nodes.find((item) => item.handle === newHandle);
        if (product && newHandle !== oldHandle) {
          const publicPath = `/product/${newHandle}`;
          const candidate = storefrontResponse(new URL(publicPath, origin), catalog, html, process.env.GOOGLE_SITE_VERIFICATION);
          if (candidate.status === 200) result = { status: 308, location: publicPath + url.search };
        }
      }
    }
    if (result.location) {
      res.setHeader('Location', result.location);
      res.setHeader('Cache-Control', 'no-store');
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
