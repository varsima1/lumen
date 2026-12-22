/** Sign-in, sessions and password resets over the models of one kind of account. */
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { AppError, notFound } from '../../common/errors.js';
import { hashPassword, verifyPassword } from './password.js';

const RESET_TTL_MS = 3_600_000;
const newToken = () => randomBytes(32).toString('base64url');
export const sha256 = (value) => createHash('sha256').update(value).digest('hex');

export function createAccounts({ Account, Session, PasswordReset, secret }) {
  const active = { active: true, deletedAt: null };
  const csrfTokenFor = (sessionToken) =>
    createHmac('sha256', secret).update(sessionToken).digest('base64url');
  const revokeSessions = (accountId, exceptToken) =>
    Session.deleteMany({
      account: accountId,
      ...(exceptToken && { tokenHash: { $ne: sha256(exceptToken) } }),
    });

  return {
    csrfTokenFor,
    revokeSessions,

    isValidCsrf(sessionToken, provided) {
      const expected = Buffer.from(csrfTokenFor(sessionToken));
      const actual = Buffer.from(String(provided ?? ''));
      return expected.length === actual.length && timingSafeEqual(expected, actual);
    },

    findActive: (email) => Account.findOne({ email: email.toLowerCase(), ...active }),

    /** Same answer, after the same work, for unknown accounts and wrong passwords. */
    async authenticate(email, password) {
      const account = await Account.findOne({ email: email.toLowerCase(), deletedAt: null })
        .select('+passwordHash')
        .lean();
      const valid = await verifyPassword(account?.passwordHash, password);
      if (!valid || !account.active) throw new AppError(401, 'invalid_credentials');
      await Account.updateOne({ _id: account._id }, { lastLoginAt: new Date() }, { timestamps: false });
      const { passwordHash: _hash, ...result } = account;
      return result;
    },

    async verifyOwnPassword(accountId, password, field = 'password') {
      const account = await Account.findById(accountId).select('+passwordHash').lean();
      if (!account) throw notFound();
      if (!(await verifyPassword(account.passwordHash, password)))
        throw new AppError(422, 'validation_failed', { fields: { [field]: 'invalid_password' } });
    },

    async openSession(accountId, { ttlMs, userAgent, ...extra }) {
      const token = newToken();
      const expiresAt = new Date(Date.now() + ttlMs);
      await Session.create({
        tokenHash: sha256(token),
        account: accountId,
        userAgent: userAgent?.slice(0, 300),
        expiresAt,
        ...extra,
      });
      return { token, expiresAt };
    },

    /** The unexpired session with its account, or null. */
    async resolveSession(token, populate = []) {
      const session = await Session.findOne({ tokenHash: sha256(token), expiresAt: { $gt: new Date() } })
        .populate({ path: 'account', populate })
        .lean();
      return session?.account?.active && !session.account.deletedAt ? session : null;
    },

    closeSession: (token) => Session.deleteOne({ tokenHash: sha256(token) }),

    async createResetToken(accountId) {
      const token = newToken();
      await PasswordReset.deleteMany({ account: accountId });
      await PasswordReset.create({
        tokenHash: sha256(token),
        account: accountId,
        expiresAt: new Date(Date.now() + RESET_TTL_MS),
      });
      return token;
    },

    /** Works once per token and signs the account out everywhere. Returns the account id. */
    async resetPassword(token, password) {
      const reset = await PasswordReset.findOneAndDelete({
        tokenHash: sha256(token),
        expiresAt: { $gt: new Date() },
      });
      if (!reset) throw new AppError(400, 'reset_link_invalid');
      await Account.updateOne({ _id: reset.account }, { passwordHash: await hashPassword(password) });
      await revokeSessions(reset.account);
      return reset.account;
    },

    async setPassword(accountId, password, keepToken) {
      await Account.updateOne({ _id: accountId }, { passwordHash: await hashPassword(password) });
      await revokeSessions(accountId, keepToken);
    },
  };
}
