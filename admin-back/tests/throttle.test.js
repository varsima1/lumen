/** Guessing of passwords and codes. */
import { describe, expect, it } from 'vitest';
import { networkOf } from '../src/modules/auth/throttle.js';
import { collection, createStaff, signedIn, unique, useDatabase } from './helpers.js';
import { code, enrolled, login, newAddress, restoreSecurity } from './security.helpers.js';

useDatabase();
restoreSecurity();
const statusOf = async (...args) => (await login(...args)).status;
const waitIsOver = () =>
  collection('admin_throttles').updateMany({}, { $set: { blockedUntil: new Date(0) } });

describe('guessing passwords', () => {
  it('has to wait after five failures, longer each time, and the right password ends it', async () => {
    const { email, password } = await createStaff('viewer');
    const address = newAddress();
    for (let attempt = 0; attempt < 5; attempt += 1)
      expect(await statusOf(email, 'wrong', address)).toBe(401);
    const refused = await login(email, password, address);
    expect(refused.status).toBe(429);
    const { retryAfter } = refused.body.error.details;
    expect(retryAfter).toBeGreaterThan(20);
    expect(retryAfter).toBeLessThanOrEqual(30);
    expect(refused.headers['retry-after']).toBe(String(retryAfter));

    await waitIsOver();
    expect(await statusOf(email, 'wrong', address)).toBe(401);
    const longer = (await login(email, password, address)).body.error.details.retryAfter;
    expect(longer).toBeGreaterThan(50);
    await waitIsOver();
    expect(await statusOf(email, password, address)).toBe(200);
    expect(await statusOf(email, 'wrong', address)).toBe(401);
  });

  it('never makes anybody wait longer than fifteen minutes', async () => {
    const { email } = await createStaff('viewer');
    const address = newAddress();
    await login(email, 'wrong', address);
    await collection('admin_throttles').updateMany({ _id: /pair/ }, { $set: { failures: 5000 } });
    await login(email, 'wrong', address);
    const { retryAfter } = (await login(email, 'wrong', address)).body.error.details;
    expect(retryAfter).toBeGreaterThan(890);
    expect(retryAfter).toBeLessThanOrEqual(900);
  });

  it('counts requests sent at the same time', async () => {
    const { email } = await createStaff('viewer');
    const address = newAddress();
    const statuses = await Promise.all(Array.from({ length: 12 }, () => statusOf(email, 'wrong', address)));
    expect(statuses.filter((status) => status === 401)).toHaveLength(5);
    expect(statuses.filter((status) => status === 429)).toHaveLength(7);
  });

  it('does not lock the owner out when others guess', async () => {
    const { email, password } = await createStaff('viewer');
    const home = newAddress();
    expect(await statusOf(email, password, home)).toBe(200);
    for (let attempt = 0; attempt < 5; attempt += 1) await login(email, 'wrong', newAddress());
    expect(await statusOf(email, password, newAddress())).toBe(200);

    // A distributed attack: strangers wait, the address known from earlier sign-ins does not.
    for (let attempt = 0; attempt < 30; attempt += 1) await login(email, 'wrong', newAddress());
    expect(await statusOf(email, password, newAddress())).toBe(429);
    expect(await statusOf(email, password, home)).toBe(200);
  });

  it('limits one address that tries many accounts', async () => {
    const address = newAddress();
    for (let attempt = 0; attempt < 30; attempt += 1)
      expect(await statusOf(`${unique()}@staff.test`, 'wrong', address)).toBe(401);
    const { email, password } = await createStaff('viewer');
    expect(await statusOf(email, password, address)).toBe(429);
    expect(await statusOf(email, password, newAddress())).toBe(200);
  });

  it('gives the same answers for unknown, disabled and existing accounts', async () => {
    const accounts = [
      await createStaff('viewer'),
      await createStaff('viewer', { active: false }),
      { email: `${unique()}@staff.test` },
    ];
    const answersFor = async ({ email }) => {
      const address = newAddress();
      const answers = [];
      for (let attempt = 0; attempt < 7; attempt += 1) {
        const { status, body } = await login(email, 'wrong', address);
        answers.push([status, body.error.code]);
      }
      return answers;
    };
    const results = [];
    for (const account of accounts) results.push(await answersFor(account));
    expect(results[1]).toEqual(results[0]);
    expect(results[2]).toEqual(results[0]);
  });

  it('treats an IPv6 network as one address', () => {
    expect(networkOf('2001:db8:1:2:3:4:5:6')).toBe('2001:db8:1:2');
    expect(networkOf('2001:0db8:1:2::9')).toBe('2001:db8:1:2');
    expect(networkOf('2001:db8::1')).toBe('2001:db8:0:0');
    expect(networkOf('::1')).toBe('0:0:0:0');
    expect(networkOf('::ffff:10.0.0.1')).toBe('::ffff:10.0.0.1');
    expect(networkOf('10.0.0.1')).toBe('10.0.0.1');
  });

  it('refuses a sign-in started by another website', async () => {
    const { email, password } = await createStaff('viewer');
    const { body } = await login(email, password, newAddress())
      .set('Origin', 'https://evil.example')
      .expect(403);
    expect(body.error.code).toBe('origin_not_allowed');
  });
});

describe('guessing codes', () => {
  it('stays limited when the attacker signs in again with the stolen password', async () => {
    const { account, secret } = await enrolled();
    const stolen = await signedIn(account);
    for (let attempt = 0; attempt < 4; attempt += 1)
      await stolen.post('/auth/mfa/verify', { code: '000000' }).expect(422);
    await stolen.post('/auth/mfa/verify', { code: '000000' }).expect(401);
    const again = await signedIn(account);
    await again.post('/auth/mfa/verify', { code: '000000' }).expect(429);
    await again.post('/auth/mfa/verify', { recoveryCode: 'AAAAA-AAAAA' }).expect(429);
    await waitIsOver();
    await again.post('/auth/mfa/verify', { code: code(secret) }).expect(200);
  });
});
