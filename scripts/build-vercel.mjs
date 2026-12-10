import { cp, mkdir, readdir, rm, copyFile, writeFile } from 'node:fs/promises';
import { build } from 'vite';

await build();
await build({
  build: { ssr: 'src/entry-server.tsx', outDir: 'dist-ssr', emptyOutDir: true, copyPublicDir: false },
  ssr: { noExternal: true },
  define: { 'process.env.NODE_ENV': JSON.stringify('production') },
});

const output = '.vercel/output';
const storefront = `${output}/functions/storefront.func`;
await rm(output, { recursive: true, force: true });
await mkdir(storefront, { recursive: true });
await cp('dist', `${output}/static`, { recursive: true, filter: (input) => !input.endsWith('/index.html') && input !== 'dist/index.html' });

const json = (path, content) => writeFile(path, JSON.stringify(content, null, 2));
const nodeConfig = { runtime: 'nodejs22.x', handler: 'index.js', launcherType: 'Nodejs', shouldAddHelpers: true };
const configure = (directory, rawBody = false) => Promise.all([
  json(`${directory}/package.json`, { type: 'module' }),
  json(`${directory}/.vc-config.json`, rawBody ? { ...nodeConfig, shouldAddHelpers: false } : nodeConfig),
]);

await Promise.all([
  cp('dist-ssr', storefront, { recursive: true }),
  cp('api', `${storefront}/api`, { recursive: true }),
  copyFile('dist/index.html', `${storefront}/template.html`),
  copyFile('server/storefront.js', `${storefront}/index.js`),
  configure(storefront),
]);

const files = (await readdir('api/shopify')).filter((file) => file.endsWith('.js'));
const apiRoutes = [];
for (const file of files) {
  const name = file.replace(/\.js$/, '');
  const path = `/api/shopify/${name}`;
  const directory = `${output}/functions${path}.func`;
  await mkdir(directory, { recursive: true });
  await Promise.all([
    configure(directory, name === 'order-paid'),
    cp('api/_lib', `${directory}/_lib`, { recursive: true }),
    mkdir(`${directory}/shopify`, { recursive: true }),
    writeFile(`${directory}/index.js`, `export { default } from './shopify/${file}';\n`),
  ]);
  await copyFile(`api/shopify/${file}`, `${directory}/shopify/${file}`);
  apiRoutes.push({ src: `${path}(?:\\.js)?$`, dest: path });
}

await json(`${output}/config.json`, {
  version: 3,
  routes: [
    {
      src: '/(.*)',
      headers: {
        'Strict-Transport-Security': 'max-age=63072000; includeSubDomains; preload',
        'X-Frame-Options': 'DENY',
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
        'Permissions-Policy': 'geolocation=(), camera=(), microphone=()',
        'X-XSS-Protection': '0',
      },
      continue: true,
    },
    { src: '/assets/(.*)', headers: { 'Cache-Control': 'public, max-age=31536000, immutable' }, continue: true },
    ...apiRoutes,
    { handle: 'filesystem' },
    { src: '/(.*)', dest: '/storefront?__route=/$1' },
  ],
});
