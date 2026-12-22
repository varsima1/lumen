// First import: it selects the application role before any model is defined.
import { env } from './config/env.js';
import path from 'node:path';
import express from 'express';
import { keepCacheFresh } from '@lumen/server-core/common/revision';
import { createApplication } from '@lumen/server-core/middleware/application';
import { apiNotFound } from '@lumen/server-core/middleware/errorHandler';
import { serveUploads, YEAR_MS } from '@lumen/server-core/middleware/uploads';
import { headers, origin } from './middleware/headers.js';
import { apiLimiter, pageLimiter } from './middleware/limits.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { loadSession } from './modules/auth/auth.service.js';
import { publicRouter } from './modules/public/public.routes.js';
import { CLIENT_ASSETS, isBuilt, renderPage } from './modules/rendering/render.js';
import { applyRedirects, seoRouter } from './modules/seo/seo.routes.js';

const HOUR_MS = 3_600_000;

/** Files of the built site. They are not counted by the page limiter. */
function serveAssets(app) {
  app.use(
    '/assets',
    express.static(path.join(CLIENT_ASSETS, 'assets'), { maxAge: YEAR_MS, immutable: true }),
    apiNotFound,
  );
  app.use(express.static(CLIENT_ASSETS, { index: false, maxAge: HOUR_MS }));
}

/** During development the site runs on its own server. */
function redirectToSite(req, res, next) {
  if (new URL(env.PUBLIC_SITE_URL).host === req.get('host')) return next();
  return res.redirect(env.PUBLIC_SITE_URL);
}

function mountPages(app) {
  const built = isBuilt();
  app.use('/uploads', serveUploads(env.uploadDir));
  if (built) serveAssets(app);
  app.use(pageLimiter, keepCacheFresh, seoRouter);
  if (built) {
    app.use(applyRedirects);
    app.get('/{*path}', renderPage);
  } else {
    app.get('/', redirectToSite);
  }
}

export const createApp = () =>
  createApplication({
    trustProxy: env.TRUST_PROXY,
    headers,
    api: {
      origin,
      limiter: apiLimiter,
      bodyLimit: '256kb',
      loadSession,
      mount(api) {
        api.use('/auth', authRouter);
        api.use(publicRouter);
      },
    },
    mountPages,
  });
