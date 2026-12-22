/** Time-based codes, encryption of their secrets and recovery codes. */
import { createCipheriv, createDecipheriv, createHash, randomBytes, randomInt } from 'node:crypto';
import { Secret, TOTP } from 'otpauth';
import { sha256 } from '@lumen/server-core/modules/accounts/accounts';
import { env } from '../../config/env.js';

const ALGORITHM = 'aes-256-gcm';
const IV_BYTES = 12;
const TAG_BYTES = 16;
const PERIOD_SECONDS = 30;
const RECOVERY_CODES = 10;
// Without characters that are easily confused.
const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const encryptionKey = createHash('sha256').update(env.MFA_ENCRYPTION_KEY).digest();

export function encrypt(text) {
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv(ALGORITHM, encryptionKey, iv, { authTagLength: TAG_BYTES });
  const body = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString('base64url');
}

export function decrypt(value) {
  const data = Buffer.from(value, 'base64url');
  const decipher = createDecipheriv(ALGORITHM, encryptionKey, data.subarray(0, IV_BYTES), {
    authTagLength: TAG_BYTES,
  });
  decipher.setAuthTag(data.subarray(IV_BYTES, IV_BYTES + TAG_BYTES));
  return decipher.update(data.subarray(IV_BYTES + TAG_BYTES), undefined, 'utf8') + decipher.final('utf8');
}

export const newSecret = () => new Secret({ size: 20 }).base32;

export const totp = (secret, label = '') =>
  new TOTP({ issuer: 'Lumen Automotive', label, period: PERIOD_SECONDS, secret: Secret.fromBase32(secret) });

/** Time step a code belongs to, allowing one step of clock difference, or null. */
export function matchingStep(secret, code, now = Date.now()) {
  const token = String(code ?? '').replace(/\s/g, '');
  if (!/^\d{6}$/.test(token)) return null;
  const delta = totp(secret).validate({ token, window: 1, timestamp: now });
  return delta === null ? null : Math.floor(now / 1000 / PERIOD_SECONDS) + delta;
}

const characters = (length) => Array.from({ length }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');
export const newRecoveryCodes = () =>
  Array.from({ length: RECOVERY_CODES }, () => `${characters(5)}-${characters(5)}`);

export const hashRecoveryCode = (code) =>
  sha256(
    String(code)
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, ''),
  );
