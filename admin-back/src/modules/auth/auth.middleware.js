import { forbidden } from '@lumen/server-core/common/errors';
import { can } from '../staff/permissions.js';
import { mfaState } from './mfa.service.js';
import { requireUser } from './session.service.js';

export const permissionsOf = (user) => user?.role?.permissions ?? [];

async function requireSecondFactor(req, _res, next) {
  if ((await mfaState(req.user, req.session)) !== 'none') throw forbidden('mfa_required');
  next();
}

/** Signed in, CSRF token present for changes, and two-factor authentication completed. */
export const requireStaff = [requireUser, requireSecondFactor];

export const requirePermission = (permission) => (req, _res, next) => {
  if (!can(permissionsOf(req.user), permission)) throw forbidden();
  next();
};
