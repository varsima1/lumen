// First import: it selects the application role before any model is defined.
import { env } from './config/env.js';
import swaggerUi from 'swagger-ui-express';
import { LANGUAGES } from '@lumen/server-core/common/localized';
import { createApplication } from '@lumen/server-core/middleware/application';
import {
  isHttps,
  noIndex,
  noStore,
  originPolicy,
  securityHeaders,
} from '@lumen/server-core/middleware/security';
import { serveUploads } from '@lumen/server-core/middleware/uploads';
import { getPublicSettings } from '@lumen/server-core/modules/settings/settings.service';
import { overridesFor } from '@lumen/server-core/modules/translations/translation.service';
import { apiLimiter } from './middleware/limits.js';
import { adminRouter } from './modules/admin/admin.routes.js';
import { mountAdminShell } from './modules/admin/adminShell.js';
import { openApiDocument } from './modules/admin/openapi.js';
import { requireStaff } from './modules/auth/auth.middleware.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { loadSession } from './modules/auth/session.service.js';

const headers = securityHeaders({
  secure: isHttps(env.ADMIN_URL),
  imageOrigins: env.S3_PUBLIC_URL ? [new URL(env.S3_PUBLIC_URL).origin] : [],
});

/** What the panel needs before anybody has signed in. */
async function bootstrap(req, res) {
  const lang = LANGUAGES.includes(req.query.lang) ? req.query.lang : LANGUAGES[0];
  const [settings, translations] = await Promise.all([getPublicSettings(), overridesFor(lang)]);
  res.json({ data: { settings, translations } });
}

function mountApi(api) {
  api.use(noIndex);
  api.get('/bootstrap', bootstrap);
  api.use('/auth', authRouter);
  api.use('/admin', adminRouter);
  api.get('/openapi.json', noStore, requireStaff, (_req, res) => res.json(openApiDocument));
  api.use('/docs', noStore, requireStaff, swaggerUi.serve, swaggerUi.setup(openApiDocument));
}

function mountPages(app) {
  app.use(noIndex);
  app.use('/uploads', serveUploads(env.uploadDir));
  app.get('/robots.txt', (_req, res) => res.type('text/plain').send('User-agent: *\nDisallow: /\n'));
  mountAdminShell(app, env.adminDist);
}

export const createApp = () =>
  createApplication({
    trustProxy: env.TRUST_PROXY,
    headers,
    api: {
      origin: originPolicy([env.ADMIN_URL]),
      limiter: apiLimiter,
      bodyLimit: '1mb',
      loadSession,
      mount: mountApi,
    },
    mountPages,
  });
