/** Set-up shared by the tests of the sign-in, sessions and the security log. */
import { afterEach } from 'vitest';
import { clearCache } from '@lumen/server-core/common/cache';
import { env } from '../src/config/env.js';
import { totp } from '../src/modules/auth/mfa.crypto.js';
import { collection, createStaff, post, signedIn } from './helpers.js';

export const POLICY = { mfaRequired: false, sessionHours: 12, idleMinutes: 120 };
export const code = (secret) => totp(secret).generate();

let lastAddress = 0;
export function newAddress() {
  lastAddress += 1;
  return `203.0.${Math.floor(lastAddress / 250)}.${(lastAddress % 250) + 1}`;
}
export const login = (email, password, address) =>
  post('/auth/login', { email, password }).set('X-Forwarded-For', address).set('User-Agent', 'Test browser');
export const eventsOf = (email) => collection('auditlogs').find({ label: email }).sort({ _id: 1 }).toArray();

/** Lets a test use the code of the current time step once more. */
export const allowCodeAgain = ({ user }) =>
  collection('admins').updateOne({ _id: user._id }, { $set: { 'mfa.lastStep': 0 } });

/** An account with two-factor authentication whose current code can still be used. */
export async function enrolled(role = 'content_manager') {
  const account = await createStaff(role);
  const client = await signedIn(account);
  const setup = (await client.post('/auth/mfa/setup').expect(200)).body.data;
  const { body } = await client.post('/auth/mfa/enable', { code: code(setup.secret) }).expect(200);
  await allowCodeAgain(account);
  return { account, client, setup, secret: setup.secret, recoveryCodes: body.data.recoveryCodes };
}

/** Undoes limits and rules after every test. */
export const restoreSecurity = () =>
  afterEach(async () => {
    await collection('admin_throttles').deleteMany({});
    await collection('security_policies').deleteMany({});
    env.REQUIRE_ADMIN_MFA = false;
    clearCache();
  });
