import QRCode from 'qrcode';
import { conflict, invalid } from '@lumen/server-core/common/errors';
import { logger } from '@lumen/server-core/config/logger';
import { Admin } from '../staff/staff.models.js';
import { securityPolicy } from '../security/policy.js';
import {
  decrypt,
  encrypt,
  hashRecoveryCode,
  matchingStep,
  newRecoveryCodes,
  newSecret,
  totp,
} from './mfa.crypto.js';

const wrongCode = (field = 'code') => invalid({ [field]: 'invalid_code' });

/** What the session still has to do: `none`, `setup_required` or `verify_required`. */
export async function mfaState(user, session) {
  if (user.mfa?.enabled) return session.mfaVerifiedAt ? 'none' : 'verify_required';
  return (await securityPolicy()).mfaRequired ? 'setup_required' : 'none';
}

/** Accounts from before two-factor authentication have no `mfa` at all. */
async function loadSecrets(id) {
  const account = await Admin.findById(id).select('+mfa.secret +mfa.pendingSecret').lean();
  return account?.mfa ?? {};
}

function readSecret(encrypted) {
  try {
    return decrypt(encrypted);
  } catch (error) {
    logger.error(
      { err: error },
      'An authenticator secret cannot be decrypted. Was MFA_ENCRYPTION_KEY changed?',
    );
    return null;
  }
}

/** Accepts a code once: the time step has to be newer than that of the last accepted code. */
async function acceptCode(user, field, encrypted, code, changes = {}) {
  const secret = readSecret(encrypted);
  const step = secret && matchingStep(secret, code);
  if (!step) return false;
  const result = await Admin.updateOne(
    // `$not` also matches accounts that never used a code. The secret must still be the checked one.
    { _id: user._id, [field]: encrypted, 'mfa.lastStep': { $not: { $gte: step } } },
    { $set: { 'mfa.lastStep': step, ...changes } },
  );
  return result.modifiedCount === 1;
}

export async function beginSetup(user) {
  const secret = newSecret();
  const { matchedCount } = await Admin.updateOne(
    { _id: user._id, 'mfa.enabled': { $ne: true } },
    { 'mfa.pendingSecret': encrypt(secret) },
  );
  if (!matchedCount) throw conflict('mfa_already_enabled');
  const otpauthUrl = totp(secret, user.email).toString();
  return { secret, otpauthUrl, qr: await QRCode.toDataURL(otpauthUrl, { margin: 1, width: 240 }) };
}

/** Turns two-factor authentication on with the first code and returns the recovery codes. */
export async function enable(user, code) {
  const { enabled, pendingSecret } = await loadSecrets(user._id);
  if (enabled) throw conflict('mfa_already_enabled');
  if (!pendingSecret) throw conflict('mfa_setup_missing');
  const recoveryCodes = newRecoveryCodes();
  const accepted = await acceptCode(user, 'mfa.pendingSecret', pendingSecret, code, {
    'mfa.enabled': true,
    'mfa.secret': pendingSecret,
    'mfa.pendingSecret': null,
    'mfa.recoveryCodes': recoveryCodes.map(hashRecoveryCode),
  });
  if (!accepted) throw wrongCode();
  return recoveryCodes;
}

async function useRecoveryCode(user, code) {
  const hash = hashRecoveryCode(code);
  const result = await Admin.updateOne(
    { _id: user._id, 'mfa.enabled': true, 'mfa.recoveryCodes': hash },
    { $pull: { 'mfa.recoveryCodes': hash } },
  );
  if (!result.modifiedCount) throw wrongCode('recoveryCode');
}

export async function requireCode(user, code) {
  const { enabled, secret } = await loadSecrets(user._id);
  if (!enabled) throw conflict('mfa_not_enabled');
  if (!(await acceptCode(user, 'mfa.secret', secret, code))) throw wrongCode();
}

/** Second step of the sign-in. */
export const verify = (user, { code, recoveryCode }) =>
  recoveryCode ? useRecoveryCode(user, recoveryCode) : requireCode(user, code);

export async function replaceRecoveryCodes(user) {
  const recoveryCodes = newRecoveryCodes();
  await Admin.updateOne({ _id: user._id }, { 'mfa.recoveryCodes': recoveryCodes.map(hashRecoveryCode) });
  return recoveryCodes;
}

/** Forgets the authenticator. `lastStep` stays, so an old code cannot be replayed. */
export const clearMfa = (id) =>
  Admin.updateOne(
    { _id: id },
    {
      $set: { 'mfa.enabled': false, 'mfa.recoveryCodes': [] },
      $unset: { 'mfa.secret': 1, 'mfa.pendingSecret': 1 },
    },
  );

export async function assertOptional() {
  if ((await securityPolicy()).mfaRequired) throw conflict('mfa_mandatory');
}
