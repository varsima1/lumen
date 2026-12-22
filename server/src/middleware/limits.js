import { randomBytes } from 'node:crypto';
import { AppError } from '@lumen/server-core/common/errors';
import { createLimiter } from '@lumen/server-core/middleware/security';
import { env } from '../config/env.js';

/** Sent by the in-process page renderer, whose API calls are not counted against the visitor. */
export const INTERNAL_KEY = randomBytes(24).toString('hex');
export const isInternal = (req) => req.get('x-internal-key') === INTERNAL_KEY;

const limiter = (minutes, limit, options) =>
  createLimiter(minutes, limit, { skip: (req) => env.isTest || isInternal(req), ...options });

export const apiLimiter = limiter(1, 400);
export const searchLimiter = limiter(1, 120);
/** Rendering a page is far more work than answering an API call. */
export const pageLimiter = limiter(1, 120);
export const vinLimiter = limiter(15, 20);
/** Each form has its own allowance, so visitors behind one address do not block each other's tasks. */
export const formLimiter = () => limiter(15, 12);
// Exercised by the test-suite as well, therefore not skipped there.
export const loginLimiter = limiter(15, 10, { skipSuccessfulRequests: true, skip: () => false });

/** Honeypot: real visitors never fill the hidden `website` field. */
export function rejectSpam(req, _res, next) {
  if (req.body?.website) throw new AppError(400, 'spam_detected');
  next();
}
