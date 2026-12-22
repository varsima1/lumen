/** Server-side rendering of the public site. */
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createCache } from '@lumen/server-core/common/cache';
import { logger } from '@lumen/server-core/config/logger';
import { getSettings } from '@lumen/server-core/modules/settings/settings.service';
import { env } from '../../config/env.js';
import { INTERNAL_KEY } from '../../middleware/limits.js';
import { countProductView } from '../analytics/visits.js';
import { normalizePageUrl } from './pageUrl.js';

const RENDERER = path.join(env.clientDist, 'server/entry-server.js');
export const CLIENT_ASSETS = path.join(env.clientDist, 'client');
export const isBuilt = () => existsSync(path.join(CLIENT_ASSETS, 'index.html')) && existsSync(RENDERER);

const SSR_TTL_MS = 30_000;
const cachedPage = createCache(500);
let assets;

function loadAssets() {
  assets ??= Promise.all([
    readFile(path.join(CLIENT_ASSETS, 'index.html'), 'utf8'),
    readFile(path.join(CLIENT_ASSETS, '.vite/manifest.json'), 'utf8').then(JSON.parse),
    import(pathToFileURL(RENDERER).href),
  ]).then(([template, manifest, entry]) => ({ template, manifest, render: entry.render }));
  return assets;
}

/** Preload tags for the chunk of the rendered page, so hydration does not wait for a waterfall. */
function preloadTags(manifest, module) {
  const files = new Set();
  const visit = (key) => {
    const chunk = manifest[key];
    if (!chunk || chunk.isEntry || files.has(chunk.file)) return;
    files.add(chunk.file);
    chunk.imports?.forEach(visit);
  };
  if (module) visit(module);
  return [...files].map((file) => `<link rel="modulepreload" crossorigin href="/${file}">`).join('');
}

const escapeState = (state) =>
  JSON.stringify(state).replace(
    /[<\u2028\u2029]/g,
    (char) => `\\u${char.charCodeAt(0).toString(16).padStart(4, '0')}`,
  );

/** Calls the application's own API over loopback, exactly like a browser would. */
async function fetchApi(port, apiPath) {
  const response = await fetch(`http://127.0.0.1:${port}/api/v1${apiPath}`, {
    headers: { 'x-internal-key': INTERNAL_KEY },
    signal: AbortSignal.timeout(10_000),
  });
  return { status: response.status, body: await response.json() };
}

const DEFAULT_ICON = '<link rel="icon" href="/favicon.svg" type="image/svg+xml" />';

/** Only the scripts of the template receive the nonce, never markup that came with the content. */
const fill = (template, { lang = 'ka', head = '', html = '', state = '', nonce, theme = 'system', icon }) =>
  template
    .replace(/<script(?=[ >])/g, `<script nonce="${nonce}"`)
    .replace('lang="ka"', `lang="${lang}"`)
    .replace('data-default-theme="system"', `data-default-theme="${theme}"`)
    .replace(DEFAULT_ICON, (current) => (icon ? `<link rel="icon" href="${icon}" />` : current))
    .replace('<!--app-head-->', () => head)
    .replace('<!--app-html-->', () => html)
    .replace('<!--app-state-->', () => state);

/** Rendered pages usually come from the cache, so their views are counted here. */
function countProductPage(pagePath, req) {
  const [, slug] = /^\/[a-z]{2}\/products\/([^/]+)\/?$/.exec(pagePath) ?? [];
  if (slug) countProductView(req, decodeURIComponent(slug));
}

export async function renderPage(req, res) {
  const { template, manifest, render } = await loadAssets();
  const { nonce } = res.locals;
  const { defaultTheme: theme, defaultLanguage, favicon } = await getSettings();
  const shell = { nonce, theme, icon: favicon?.url };
  res.type('html').set('Cache-Control', 'no-cache');
  // Pages behind a token (drafts, password reset) are loaded by the browser and never cached here.
  if (req.query.preview || req.query.token) {
    res.set({ 'X-Robots-Tag': 'noindex, nofollow', 'Cache-Control': 'no-store' });
    return res.send(
      fill(template, {
        ...shell,
        lang: /^\/([a-z]{2})(\/|$)/.exec(req.path)?.[1],
        head: '<title>Lumen Automotive</title><meta name="robots" content="noindex">',
      }),
    );
  }
  if (req.path === '/') return res.redirect(302, `/${defaultLanguage}`);

  const url = normalizePageUrl(req.originalUrl);
  try {
    const page = await cachedPage(url, SSR_TTL_MS, () =>
      render({
        url,
        origin: env.PUBLIC_SITE_URL,
        fetchApi: (apiPath) => fetchApi(req.socket.localPort, apiPath),
      }),
    );
    if (page.redirect) return res.redirect(302, page.redirect);
    if (page.status === 200) countProductPage(req.path, req);
    const state = `<script nonce="${nonce}">window.__LUMEN_STATE__=${escapeState(page.state)}</script>`;
    const head = page.head + preloadTags(manifest, page.module);
    return res
      .status(page.status)
      .send(fill(template, { lang: page.lang, head, html: page.html, state, ...shell }));
  } catch (error) {
    // The browser can still render the page on its own.
    logger.error({ err: error, url }, 'Server-side rendering failed');
    return res.status(500).send(fill(template, { ...shell, head: '<title>Lumen Automotive</title>' }));
  }
}
