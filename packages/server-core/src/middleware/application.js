/** The parts of the HTTP pipeline both APIs share. */
import compression from 'compression';
import cookieParser from 'cookie-parser';
import express from 'express';
import { keepCacheFresh } from '../common/revision.js';
import { isDatabaseReady } from '../config/database.js';
import { apiNotFound, errorHandler } from './errorHandler.js';
import { cspNonce, rejectUnsafeKeys } from './security.js';

function health(_req, res) {
  const ready = isDatabaseReady();
  res.status(ready ? 200 : 503).json({ data: { status: ready ? 'ok' : 'unavailable' } });
}

/** JSON API with origin, body and session checks. `mount(router)` adds the routes. */
function createApi({ origin, limiter, bodyLimit, loadSession, mount }) {
  const api = express.Router();
  api.get('/health', health);
  api.use(
    origin.corsPolicy,
    limiter,
    origin.verifyOrigin,
    express.json({ limit: bodyLimit }),
    rejectUnsafeKeys,
    cookieParser(),
    keepCacheFresh,
    loadSession,
  );
  mount(api);
  api.use(apiNotFound);
  return api;
}

/** `mountPages(app)` adds everything outside `/api`. */
export function createApplication({ trustProxy, headers, api, mountPages }) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', trustProxy);
  app.use(cspNonce, headers, compression());
  app.use('/api/v1', createApi(api));
  app.use('/api', apiNotFound);
  mountPages(app);
  app.use(apiNotFound);
  app.use(errorHandler);
  return app;
}
