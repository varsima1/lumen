/** Staff sessions: cookie, idle time, absolute lifetime and replacement of the session id. */
import { randomBytes } from 'node:crypto';
import { AppError, notFound } from '@lumen/server-core/common/errors';
import { isObjectId } from '@lumen/server-core/common/validators';
import { cookieName, isHttps } from '@lumen/server-core/middleware/security';
import { createSessionMiddleware } from '@lumen/server-core/middleware/session';
import { createAccounts, sha256 } from '@lumen/server-core/modules/accounts/accounts';
import { env } from '../../config/env.js';
import { securityPolicy } from '../security/policy.js';
import { Admin, AdminPasswordReset, AdminSession } from '../staff/staff.models.js';
import { mfaState } from './mfa.service.js';

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
/** Time to finish the second step after the password was accepted. */
const PENDING_MS = 15 * MINUTE_MS;
const MAX_CODE_FAILURES = 5;
const secure = isHttps(env.ADMIN_URL);

export const accounts = createAccounts({
  Account: Admin,
  Session: AdminSession,
  PasswordReset: AdminPasswordReset,
  secret: env.SESSION_SECRET,
});

/** Limits follow the current policy, so a stricter rule also applies to sessions already open. */
const isExpired = ({ createdAt, lastSeenAt }, { sessionHours, idleMinutes }) =>
  Date.now() - createdAt > sessionHours * HOUR_MS || Date.now() - lastSeenAt > idleMinutes * MINUTE_MS;

async function resolveSession(token) {
  const session = await accounts.resolveSession(token, 'role');
  if (!session) return null;
  if (isExpired(session, await securityPolicy())) {
    await accounts.closeSession(token);
    return null;
  }
  if (Date.now() - session.lastSeenAt > MINUTE_MS)
    await AdminSession.updateOne({ _id: session._id }, { lastSeenAt: new Date() });
  return session;
}

export const SESSION_COOKIE = cookieName('lumen_admin', { isProduction: env.isProduction, secure });
export const { loadSession, requireUser, setSessionCookie, clearSessionCookie } = createSessionMiddleware({
  accounts,
  cookie: SESSION_COOKIE,
  secure,
  resolve: resolveSession,
});

/** Opens a session after the password check. It is short-lived while the second factor is missing. */
export async function openSession(req, account) {
  if (req.sessionToken) await accounts.closeSession(req.sessionToken);
  const { sessionHours } = await securityPolicy();
  const pending = (await mfaState(account, {})) !== 'none';
  const session = await accounts.openSession(account._id, {
    ttlMs: pending ? PENDING_MS : sessionHours * HOUR_MS,
    userAgent: req.get('user-agent'),
    ip: req.ip,
  });
  return { ...session, pending };
}

/** Completes the second factor under a new session id; the id known before it stops working. */
export async function promoteSession(req) {
  const token = randomBytes(32).toString('base64url');
  const { sessionHours } = await securityPolicy();
  const expiresAt = new Date(req.session.createdAt.getTime() + sessionHours * HOUR_MS);
  const { matchedCount } = await AdminSession.updateOne(
    { tokenHash: sha256(req.sessionToken) },
    { tokenHash: sha256(token), expiresAt, mfaVerifiedAt: new Date(), mfaFailures: 0 },
  );
  if (!matchedCount) throw new AppError(401, 'authentication_required');
  return { token, expiresAt };
}

/** Counts a wrong code. After several the password has to be entered again. */
export async function countCodeFailure(session) {
  const updated = await AdminSession.findOneAndUpdate(
    { _id: session._id },
    { $inc: { mfaFailures: 1 } },
    { returnDocument: 'after' },
  ).lean();
  if (updated && updated.mfaFailures < MAX_CODE_FAILURES) return;
  await AdminSession.deleteOne({ _id: session._id });
  throw new AppError(401, 'authentication_required');
}

export async function listSessions(accountId, currentSession) {
  const [policy, sessions] = await Promise.all([
    securityPolicy(),
    AdminSession.find({ account: accountId, expiresAt: { $gt: new Date() } })
      .sort({ lastSeenAt: -1 })
      .select('userAgent ip createdAt lastSeenAt')
      .lean(),
  ]);
  return sessions
    .filter((session) => !isExpired(session, policy))
    .map((session) => ({ ...session, current: Boolean(currentSession?._id.equals(session._id)) }));
}

export async function closeSessionOf(accountId, sessionId) {
  const { deletedCount } = isObjectId(sessionId)
    ? await AdminSession.deleteOne({ _id: sessionId, account: accountId })
    : { deletedCount: 0 };
  if (!deletedCount) throw notFound();
}
