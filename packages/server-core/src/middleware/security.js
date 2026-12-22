import { randomBytes } from 'node:crypto';
import cors from 'cors';
import { rateLimit } from 'express-rate-limit';
import helmet from 'helmet';
import { AppError, forbidden } from '../common/errors.js';

const SAFE_METHODS = ['GET', 'HEAD', 'OPTIONS'];
export const isSafeMethod = (method) => SAFE_METHODS.includes(method);

export const isHttps = (url) => url.startsWith('https:');

/** `__Host-` cookies are bound to one host and to HTTPS. */
export const cookieName = (name, { isProduction, secure }) =>
  isProduction && secure ? `__Host-${name}` : name;

/** Adds `res.locals.nonce`, the only way for an inline script to run. */
export function cspNonce(_req, res, next) {
  res.locals.nonce = randomBytes(16).toString('base64');
  next();
}

/** `directives` extends or replaces the strict defaults. */
export const securityHeaders = ({ secure, directives = {}, imageOrigins = [] }) =>
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", (_req, res) => `'nonce-${res.locals.nonce}'`],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:', 'blob:', ...imageOrigins],
        fontSrc: ["'self'"],
        connectSrc: ["'self'"],
        objectSrc: ["'none'"],
        frameAncestors: ["'self'"],
        upgradeInsecureRequests: secure ? [] : null,
        ...directives,
      },
    },
    strictTransportSecurity: secure,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  });

/** CORS and cross-site request checks for the given browser origins. */
export function originPolicy(urls) {
  const allowed = new Set(urls.map((url) => new URL(url).origin));
  return {
    corsPolicy: cors({
      origin: (origin, callback) => callback(null, !origin || allowed.has(origin)),
      credentials: true,
    }),
    /** Rejects cross-site state-changing requests, including login CSRF. */
    verifyOrigin(req, _res, next) {
      const origin = req.get('origin');
      if (isSafeMethod(req.method) || !origin || allowed.has(origin)) return next();
      if (URL.canParse(origin) && new URL(origin).host === req.get('host')) return next();
      throw forbidden('origin_not_allowed');
    },
  };
}

const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const isUnsafeKey = (key) => key.startsWith('$') || key.includes('.') || UNSAFE_KEYS.has(key);

/**
 * Refuses MongoDB operators, dotted paths and prototype keys anywhere in a JSON body. A dotted key
 * such as `permissions.0` would reach a nested value behind the checks of its top-level field.
 */
export function rejectUnsafeKeys(req, _res, next) {
  const visit = (value, depth) => {
    if (!value || typeof value !== 'object') return;
    if (depth > 16) throw new AppError(400, 'malformed_request');
    for (const [key, child] of Object.entries(value)) {
      if (isUnsafeKey(key)) throw new AppError(400, 'malformed_request');
      visit(child, depth + 1);
    }
  };
  visit(req.body, 0);
  next();
}

/** One counter per limiter and address. */
export const createLimiter = (windowMinutes, limit, options = {}) =>
  rateLimit({
    windowMs: windowMinutes * 60_000,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (_req, _res, next) => next(new AppError(429, 'too_many_requests')),
    ...options,
  });

export function noStore(_req, res, next) {
  res.set('Cache-Control', 'no-store');
  next();
}
export function noIndex(_req, res, next) {
  res.set('X-Robots-Tag', 'noindex, nofollow');
  next();
}
