import { AppError, forbidden } from '../common/errors.js';
import { isSafeMethod } from './security.js';

/** Cookie handling and guards over an accounts service (modules/accounts/accounts.js). */
export function createSessionMiddleware({ accounts, cookie, secure, resolve = accounts.resolveSession }) {
  const cookieOptions = (expires) => ({ httpOnly: true, sameSite: 'lax', secure, path: '/', expires });
  return {
    /** Attaches `req.session`, `req.user` and `req.sessionToken` when a valid cookie is present. */
    async loadSession(req, _res, next) {
      const token = req.cookies?.[cookie];
      const session = typeof token === 'string' && token ? await resolve(token) : null;
      if (session) Object.assign(req, { session, user: session.account, sessionToken: token });
      next();
    },
    requireUser(req, _res, next) {
      if (!req.user) throw new AppError(401, 'authentication_required');
      if (!isSafeMethod(req.method) && !accounts.isValidCsrf(req.sessionToken, req.get('x-csrf-token')))
        throw forbidden('invalid_csrf_token');
      next();
    },
    setSessionCookie: (res, { token, expiresAt }) => res.cookie(cookie, token, cookieOptions(expiresAt)),
    clearSessionCookie: (res) => res.clearCookie(cookie, cookieOptions()),
  };
}
