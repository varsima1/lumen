import { isHttps, originPolicy, securityHeaders } from '@lumen/server-core/middleware/security';
import { env } from '../config/env.js';

const GOOGLE = ['https://www.googletagmanager.com', 'https://*.google-analytics.com'];

export const headers = securityHeaders({
  secure: isHttps(env.PUBLIC_SITE_URL),
  imageOrigins: [...GOOGLE, ...(env.S3_PUBLIC_URL ? [new URL(env.S3_PUBLIC_URL).origin] : [])],
  directives: {
    scriptSrc: ["'self'", (_req, res) => `'nonce-${res.locals.nonce}'`, GOOGLE[0]],
    connectSrc: ["'self'", ...GOOGLE],
    frameSrc: ["'self'", 'https://www.google.com', 'https://www.openstreetmap.org'],
  },
});

export const origin = originPolicy([env.PUBLIC_SITE_URL]);
