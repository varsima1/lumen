import { StrictMode } from 'react';
import { hydrate } from '@tanstack/react-query';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { createQueryClient } from '@lumen/shared-utils/queryClient';
import './styles/index.css';

const container = document.getElementById('root');
const queryClient = createQueryClient();

async function start() {
  // The standalone Vercel preview uses checked-in public content, without an API server.
  if (import.meta.env.VITE_STANDALONE_PREVIEW === 'true') {
    const [{ setClientFetch }, { createPreviewTransport }, { default: content }] = await Promise.all([
      import('@lumen/shared-utils/api'),
      import('./preview/transport.js'),
      import('./preview/public-content.json'),
    ]);
    setClientFetch(createPreviewTransport(content));
    const { settings } = content.bootstraps.ka;
    document.documentElement.style.setProperty('--brand', settings.colors.primary);
    document.documentElement.style.setProperty('--brand-dark', settings.colors.primaryDark);
    if (settings.design?.radius === 'soft') document.documentElement.style.setProperty('--radius', '0.5rem');
  }
  const [{ PublicApp }, { messagesQuery }, { languageFrom, routeFor }] = await Promise.all([
    import('./app/PublicApp.jsx'),
    import('./lib/messages.js'),
    import('./routes/matching.js'),
  ]);
  if (window.__LUMEN_STATE__) hydrate(queryClient, window.__LUMEN_STATE__);
  // Texts and page code are ready before the first render, so server markup is never replaced by a skeleton.
  const { pathname } = window.location;
  await Promise.all([
    queryClient.prefetchQuery(messagesQuery(languageFrom(pathname) ?? 'ka')),
    routeFor(pathname).load(),
  ]);
  const app = (
    <StrictMode>
      <BrowserRouter>
        <PublicApp queryClient={queryClient} />
      </BrowserRouter>
    </StrictMode>
  );
  if (container.firstElementChild) hydrateRoot(container, app);
  else createRoot(container).render(app);
}
start();
