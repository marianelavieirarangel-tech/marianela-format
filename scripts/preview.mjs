import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';

const root = resolve('.vercel/output');
const staticRoot = resolve(root, 'static');
const { default: storefront } = await import(`${root}/functions/storefront.func/index.js`);
const mime = { '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.css': 'text/css', '.webp': 'image/webp', '.avif': 'image/avif', '.txt': 'text/plain' };
const port = Number(process.env.PORT || 4173);

createServer(async (req, res) => {
  const { pathname, searchParams } = new URL(req.url, 'http://localhost');
  req.query = Object.fromEntries(searchParams);
  res.status = (status) => { res.statusCode = status; return res; };
  res.json = (value) => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(value)); };
  try {
    if (/^\/api\/shopify\/[a-z-]+(?:\.js)?$/.test(pathname)) {
      const name = pathname.replace(/\.js$/, '');
      const { default: handler } = await import(`${root}/functions${name}.func/index.js`);
      if (req.method === 'POST' && !pathname.includes('webhook-handler') && !pathname.includes('order-paid')) {
        const chunks = [];
        for await (const chunk of req) chunks.push(chunk);
        req.body = chunks.length ? JSON.parse(Buffer.concat(chunks).toString()) : null;
      }
      return await handler(req, res);
    }
    const file = resolve(staticRoot, '.' + decodeURIComponent(pathname));
    if (file.startsWith(staticRoot + sep) && extname(file)) {
      const bytes = await readFile(file).catch(() => null);
      if (bytes) {
        res.setHeader('Content-Type', mime[extname(file)] || 'application/octet-stream');
        return res.end(req.method === 'HEAD' ? undefined : bytes);
      }
    }
    await storefront(req, res);
  } catch {
    res.status(500).end('Error en la vista previa.');
  }
}).listen(port, '0.0.0.0', () => console.log(`Vista previa SSR en http://localhost:${port}`));
