import { describe, expect, it } from 'vitest';
import { decrypt, encrypt, matchingStep, newSecret, totp } from '../src/modules/auth/mfa.crypto.js';
import { collection, createStaff, post, signedIn, staffClient, useDatabase } from './helpers.js';
import { allowCodeAgain, code, enrolled, POLICY, restoreSecurity } from './security.helpers.js';

useDatabase();
restoreSecurity();

describe('codes', () => {
  it('accepts one step of clock difference', () => {
    const secret = newSecret();
    const now = 1_800_000_000_000;
    const at = (offset) => totp(secret).generate({ timestamp: now + offset });
    const step = Math.floor(now / 30_000);
    expect(matchingStep(secret, at(0), now)).toBe(step);
    expect(matchingStep(secret, at(-30_000), now)).toBe(step - 1);
    expect(matchingStep(secret, at(-120_000), now)).toBeNull();
    expect(matchingStep(secret, 'abc', now)).toBeNull();
  });

  it('detects changed ciphertext', () => {
    const encrypted = encrypt('secret');
    expect(decrypt(encrypted)).toBe('secret');
    const changed = Buffer.from(encrypted, 'base64url');
    changed[changed.length - 1] ^= 1;
    expect(() => decrypt(changed.toString('base64url'))).toThrow();
  });
});

describe('two-factor authentication', () => {
  it('stores the secret encrypted and asks for a code at the next sign-in', async () => {
    const { account, secret, setup, recoveryCodes } = await enrolled();
    expect(setup.otpauthUrl).toMatch(/^otpauth:\/\/totp\//);
    expect(setup.qr).toMatch(/^data:image\/png/);
    expect(new Set(recoveryCodes).size).toBe(10);
    const stored = JSON.stringify(await collection('admins').findOne({ _id: account.user._id }));
    expect(stored).not.toContain(secret);
    expect(stored).not.toContain(recoveryCodes[0]);

    const client = await signedIn(account);
    expect(client.session).toMatchObject({ mfa: 'verify_required', user: { mfaEnabled: true } });
    expect((await client.get('/admin/posts').expect(403)).body.error.code).toBe('mfa_required');
    await client.get('/auth/sessions').expect(403);
    const { body } = await client.post('/auth/mfa/verify', { code: code(secret) }).expect(200);
    expect(body.data.mfa).toBe('none');
    await client.get('/admin/posts').expect(200);

    const replay = await signedIn(account);
    await replay.post('/auth/mfa/verify', { code: code(secret) }).expect(422);
  });

  it('accepts every recovery code once', async () => {
    const { account, recoveryCodes } = await enrolled();
    const [recoveryCode] = recoveryCodes;
    await (await signedIn(account)).post('/auth/mfa/verify', { recoveryCode }).expect(200);
    const { body } = await (await signedIn(account)).post('/auth/mfa/verify', { recoveryCode }).expect(422);
    expect(body.error.fields).toEqual({ recoveryCode: 'invalid_code' });
  });

  it('closes the session after repeated wrong codes', async () => {
    const { account } = await enrolled();
    const client = await signedIn(account);
    for (let attempt = 0; attempt < 4; attempt += 1)
      await client.post('/auth/mfa/verify', { code: '000000' }).expect(422);
    await client.post('/auth/mfa/verify', { code: '000000' }).expect(401);
    expect((await client.get('/auth/me')).body.data.user).toBeNull();
  });

  it('ends sessions opened with the password alone when it is enabled', async () => {
    const account = await createStaff('content_manager');
    const [client, other] = [await signedIn(account), await signedIn(account)];
    const { secret } = (await client.post('/auth/mfa/setup')).body.data;
    await client.post('/auth/mfa/enable', { code: code(secret) }).expect(200);
    await client.get('/admin/posts').expect(200);
    await other.get('/admin/posts').expect(401);
  });

  it('can be set up by accounts from before it existed', async () => {
    const account = await createStaff('content_manager');
    await collection('admins').updateOne({ _id: account.user._id }, { $unset: { mfa: 1 } });
    const client = await signedIn(account);
    await client.post('/auth/mfa/verify', { code: '000000' }).expect(409);
    const { secret } = (await client.post('/auth/mfa/setup').expect(200)).body.data;
    await client.post('/auth/mfa/enable', { code: '000000' }).expect(422);
    await client.post('/auth/mfa/enable', { code: code(secret) }).expect(200);
    await client.get('/admin/posts').expect(200);
    expect((await signedIn(account)).session.mfa).toBe('verify_required');
  });

  it('accepts a code sent twice at the same time only once', async () => {
    const { account, secret } = await enrolled();
    const clients = [await signedIn(account), await signedIn(account)];
    const results = await Promise.all(
      clients.map((client) => client.post('/auth/mfa/verify', { code: code(secret) })),
    );
    expect(results.map(({ status }) => status).sort()).toEqual([200, 422]);
  });

  it('needs the password and a code to renew recovery codes or to switch it off', async () => {
    const { account, client, secret, recoveryCodes } = await enrolled();
    const { password } = account;
    await client.post('/auth/mfa/recovery-codes', { password: 'wrong', code: code(secret) }).expect(422);
    const renewed = await client
      .post('/auth/mfa/recovery-codes', { password, code: code(secret) })
      .expect(200);
    expect(renewed.body.data.recoveryCodes).not.toContain(recoveryCodes[0]);
    await client.post('/auth/mfa/disable', { password, code: '000000' }).expect(422);
    await allowCodeAgain(account);
    await client.post('/auth/mfa/disable', { password, code: code(secret) }).expect(204);
    expect((await signedIn(account)).session.mfa).toBe('none');
  });

  it('can be reset by an administrator, who appears in the security log', async () => {
    const { account } = await enrolled();
    const admin = await staffClient();
    await admin.post(`/admin/users/${account.user.id}/reset-mfa`).expect(204);
    expect((await signedIn(account)).session.mfa).toBe('none');
    const events = (await admin.get('/admin/security/events').expect(200)).body.data;
    const actions = events.filter(({ label }) => label === account.email).map(({ action }) => action);
    expect(actions).toEqual(expect.arrayContaining(['mfa_enabled', 'mfa_reset']));
  });
});

describe('security policy', () => {
  it('demands the set-up from everybody once it is mandatory', async () => {
    const admin = await staffClient();
    await admin.put('/admin/security', { ...POLICY, mfaRequired: true }).expect(200);
    const account = await createStaff('content_manager');
    const client = await signedIn(account);
    expect(client.session.mfa).toBe('setup_required');
    expect((await client.get('/admin/posts').expect(403)).body.error.code).toBe('mfa_required');
    const { secret } = (await client.post('/auth/mfa/setup').expect(200)).body.data;
    await client.post('/auth/mfa/enable', { code: code(secret) }).expect(200);
    await client.get('/admin/posts').expect(200);
    await allowCodeAgain(account);
    const { body } = await client
      .post('/auth/mfa/disable', { password: account.password, code: code(secret) })
      .expect(409);
    expect(body.error.code).toBe('mfa_mandatory');
  });

  it('refuses unreasonable values', async () => {
    const admin = await staffClient();
    await admin.put('/admin/security', { ...POLICY, sessionHours: 0 }).expect(422);
    await post('/auth/login', { email: { $ne: '' }, password: 'x' }).expect(400);
  });
});
