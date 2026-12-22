/** Server entry: renders one public address to HTML together with its data and head tags. */
import { StrictMode } from 'react';
import { dehydrate } from '@tanstack/react-query';
import { Buffer } from 'node:buffer';
import { Writable } from 'node:stream';
import { renderToPipeableStream } from 'react-dom/server';
import { StaticRouter } from 'react-router';
import { PublicApp } from './app/PublicApp.jsx';
import { ServerContext } from './components/common/Seo.jsx';
import { setServerFetch } from '@lumen/shared-utils/api';
import { MESSAGES_KEY, messagesQuery } from './lib/messages.js';
import { createQueryClient } from '@lumen/shared-utils/queryClient';
import { renderSeoTags } from './lib/seo.js';
import { languageFrom, routeFor } from './routes/matching.js';
import { bootstrapQuery } from './services/queries.js';
import textCyrillic from '@fontsource-variable/google-sans/files/google-sans-cyrillic-wght-normal.woff2?url';
import textGeorgian from '@fontsource-variable/google-sans/files/google-sans-georgian-wght-normal.woff2?url';
import textLatin from '@fontsource-variable/google-sans/files/google-sans-latin-wght-normal.woff2?url';
import displayCyrillic from '@fontsource-variable/noto-sans/files/noto-sans-cyrillic-wdth-normal.woff2?url';
import displayLatin from '@fontsource-variable/noto-sans/files/noto-sans-latin-wdth-normal.woff2?url';
import displayGeorgian from '@fontsource-variable/noto-sans-georgian/files/noto-sans-georgian-georgian-wdth-normal.woff2?url';

const TIMEOUT_MS = 15_000;

function renderToHtml(element) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let failure = null;
    const timer = setTimeout(() => stream.abort(new Error('Rendering timed out')), TIMEOUT_MS);
    const target = new Writable({
      write(chunk, _encoding, done) {
        chunks.push(chunk);
        done();
      },
      final(done) {
        done();
        if (failure) reject(failure);
        else resolve(Buffer.concat(chunks).toString('utf8'));
      },
    });
    const stream = renderToPipeableStream(element, {
      // Complete pages are inlined in order; no inline scripts are needed to reveal content.
      progressiveChunkSize: Number.MAX_SAFE_INTEGER,
      onAllReady() {
        clearTimeout(timer);
        stream.pipe(target);
      },
      onError(error) {
        failure ??= error;
      },
      onShellError(error) {
        clearTimeout(timer);
        reject(error);
      },
    });
  });
}

/** Appearance settings for the first paint. The defaults of the style sheet live in a layer, so these win. */
const appearanceStyle = ({ colors: { primary, primaryDark }, design }) =>
  `<style>:root{--brand:${primary};--brand-dark:${primaryDark}${design?.radius === 'soft' ? ';--radius:0.5rem' : ''}}</style>`;

/** The faces of the visible language, requested before the style sheet names them. */
const FONTS = {
  ka: [displayGeorgian, textGeorgian],
  en: [displayLatin, textLatin],
  ru: [displayCyrillic, textCyrillic],
};
const fontPreloads = (lang) =>
  FONTS[lang]
    .map((url) => `<link rel="preload" href="${url}" as="font" type="font/woff2" crossorigin>`)
    .join('');

export async function render({ url, origin, fetchApi }) {
  setServerFetch(fetchApi);
  const { pathname, search } = new URL(url, origin);
  const lang = languageFrom(pathname);
  const queryClient = createQueryClient();
  const { settings } = await queryClient.fetchQuery(bootstrapQuery(lang ?? 'ka'));
  if (!lang || !settings.activeLanguages.includes(lang)) {
    return {
      redirect: `/${settings.defaultLanguage}${lang ? pathname.slice(3) : pathname === '/' ? '' : pathname}${search}`,
    };
  }

  const route = routeFor(pathname);
  await Promise.all([queryClient.prefetchQuery(messagesQuery(lang)), route.load()]);
  const context = { origin, status: 200, tags: { title: settings.seo.titleSuffix, elements: [] } };
  const html = await renderToHtml(
    <ServerContext value={context}>
      <StrictMode>
        <StaticRouter location={url}>
          <PublicApp queryClient={queryClient} />
        </StaticRouter>
      </StrictMode>
    </ServerContext>,
  );
  const state = dehydrate(queryClient, {
    shouldDehydrateQuery: ({ queryKey, state: { status } }) =>
      status === 'success' && queryKey[0] !== MESSAGES_KEY,
  });
  queryClient.clear();
  return {
    html,
    state,
    lang,
    status: context.status,
    head: fontPreloads(lang) + renderSeoTags(context.tags) + appearanceStyle(settings),
    module: route.module,
  };
}
