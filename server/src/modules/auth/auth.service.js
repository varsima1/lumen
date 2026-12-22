/** Customer accounts. Staff accounts live in other collections this server cannot read. */
import { AppError } from '@lumen/server-core/common/errors';
import { logger } from '@lumen/server-core/config/logger';
import { cookieName, isHttps } from '@lumen/server-core/middleware/security';
import { createSessionMiddleware } from '@lumen/server-core/middleware/session';
import { createAccounts } from '@lumen/server-core/modules/accounts/accounts';
import { Customer } from '@lumen/server-core/modules/accounts/customer.model';
import {
  CustomerPasswordReset,
  CustomerSession,
} from '@lumen/server-core/modules/accounts/customerSession.models';
import { hashPassword } from '@lumen/server-core/modules/accounts/password';
import { env } from '../../config/env.js';
import { mailer } from '../../config/mailer.js';

const SESSION_TTL_MS = env.SESSION_TTL_HOURS * 3_600_000;
const secure = isHttps(env.PUBLIC_SITE_URL);

export const accounts = createAccounts({
  Account: Customer,
  Session: CustomerSession,
  PasswordReset: CustomerPasswordReset,
  secret: env.SESSION_SECRET,
});
export const SESSION_COOKIE = cookieName('lumen_customer', { isProduction: env.isProduction, secure });
export const { loadSession, requireUser, setSessionCookie, clearSessionCookie } = createSessionMiddleware({
  accounts,
  cookie: SESSION_COOKIE,
  secure,
});

const openSession = async (customer, userAgent) => ({
  ...(await accounts.openSession(customer._id, { ttlMs: SESSION_TTL_MS, userAgent })),
  customer,
});

export const login = async ({ email, password }, userAgent) =>
  openSession(await accounts.authenticate(email, password), userAgent);

export async function register({ name, email, phone, password }, userAgent) {
  const taken = new AppError(409, 'validation_failed', { fields: { email: 'already_exists' } });
  if (await Customer.exists({ email: email.toLowerCase() })) throw taken;
  const passwordHash = await hashPassword(password);
  const customer = await Customer.create({ name, email, phone, passwordHash }).catch((error) => {
    throw error.code === 11000 ? taken : error;
  });
  return openSession(customer.toObject(), userAgent);
}

async function sendResetLink(email) {
  const customer = await accounts.findActive(email).lean();
  if (!customer) return;
  const token = await accounts.createResetToken(customer._id);
  await mailer.sendMail({
    to: customer.email,
    subject: 'Lumen Automotive: password reset',
    text: `Open this link within one hour to set a new password:\n${env.PUBLIC_SITE_URL}/ka/account/reset-password?token=${token}`,
  });
}

/** Runs in the background, so neither the answer nor its timing reveals whether the account exists. */
export function requestPasswordReset(email) {
  sendResetLink(email).catch((error) => logger.error({ err: error }, 'Password reset could not be sent'));
}

export async function changePassword(customer, { currentPassword, password }, token) {
  await accounts.verifyOwnPassword(customer._id, currentPassword, 'currentPassword');
  await accounts.setPassword(customer._id, password, token);
}
