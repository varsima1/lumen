/** Staff sign-in and passwords. Customers sign in at the public server only. */
import { AppError } from '@lumen/server-core/common/errors';
import { logger } from '@lumen/server-core/config/logger';
import { env } from '../../config/env.js';
import { mailer } from '../../config/mailer.js';
import { recordSecurityEvent } from '../audit/audit.model.js';
import { Admin, AdminPasswordReset } from '../staff/staff.models.js';
import { accounts, openSession } from './session.service.js';
import { throttled } from './throttle.js';

/** First step of the sign-in. `login` is recorded only when no second factor is left to do. */
export async function login(req) {
  const { email, password } = req.body;
  try {
    const account = await throttled(req, 'password', email, () => accounts.authenticate(email, password));
    const session = await openSession(req, account);
    await recordSecurityEvent(req, session.pending ? 'password_accepted' : 'login', account, {
      actor: account,
    });
    return session;
  } catch (error) {
    if (error instanceof AppError && error.status === 401)
      await recordSecurityEvent(req, 'login_failed', { email: email.toLowerCase() }, { actor: null });
    throw error;
  }
}

export async function createResetLink(admin) {
  const token = await accounts.createResetToken(admin._id);
  return `${env.ADMIN_URL}/reset-password?token=${token}`;
}

async function sendResetLink(req, email) {
  const admin = await accounts.findActive(email).lean();
  if (!admin) return;
  await recordSecurityEvent(req, 'password_reset_requested', admin);
  await mailer.sendMail({
    to: admin.email,
    subject: 'Lumen Automotive: password reset',
    text: `Open this link within one hour to set a new password:\n${await createResetLink(admin)}`,
  });
}

/** Runs in the background, so neither the answer nor its timing reveals whether the account exists. */
export function requestPasswordReset(req) {
  sendResetLink(req, req.body.email).catch((error) =>
    logger.error({ err: error }, 'Password reset could not be sent'),
  );
}

/** Two-factor authentication stays on: the link alone never opens an account that uses it. */
export async function resetPassword(req) {
  const id = await accounts.resetPassword(req.body.token, req.body.password);
  const account = await Admin.findById(id).select('name email').lean();
  await recordSecurityEvent(req, 'password_reset', account, { actor: account });
}

/** Ends every way into the account that depends on the previous password. */
export async function revokeAccess(accountId, exceptToken) {
  await accounts.revokeSessions(accountId, exceptToken);
  await AdminPasswordReset.deleteMany({ account: accountId });
}

export async function changePassword(req) {
  const { currentPassword, password } = req.body;
  await throttled(req, 'password', req.user.email, () =>
    accounts.verifyOwnPassword(req.user._id, currentPassword, 'currentPassword'),
  );
  await accounts.setPassword(req.user._id, password, req.sessionToken);
  await revokeAccess(req.user._id, req.sessionToken);
  await recordSecurityEvent(req, 'password_changed', req.user);
}
