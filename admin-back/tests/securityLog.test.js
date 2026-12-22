/** The security log, its retention and rules that come from the environment. */
import { describe, expect, it } from 'vitest';
import { clearCache } from '@lumen/server-core/common/cache';
import { env } from '../src/config/env.js';
import { purgeAuditLog } from '../src/jobs/index.js';
import { collection, createStaff, signedIn, staffClient, unique, useDatabase } from './helpers.js';
import { code, enrolled, eventsOf, login, newAddress, POLICY, restoreSecurity } from './security.helpers.js';

useDatabase();
restoreSecurity();

describe('the security log', () => {
  it('records both steps of the sign-in with address and browser', async () => {
    const { email, password } = await createStaff('viewer');
    const address = newAddress();
    await login(email, 'wrong-password', address);
    await login(email.toUpperCase(), password, address);
    const [failure, success, ...rest] = await eventsOf(email);
    expect(rest).toEqual([]);
    const origin = { resource: 'security', ip: address, userAgent: 'Test browser' };
    expect(failure).toMatchObject({ action: 'login_failed', userName: '', ...origin });
    expect(success).toMatchObject({ action: 'login', userName: 'viewer', ...origin });
    expect(JSON.stringify(failure)).not.toContain('wrong-password');

    const second = await enrolled();
    const client = await signedIn(second.account);
    await client.post('/auth/mfa/verify', { code: '000000' }).expect(422);
    await client.post('/auth/mfa/verify', { recoveryCode: second.recoveryCodes[0] }).expect(200);
    const actions = (await eventsOf(second.account.email)).map(({ action }) => action);
    expect(actions).toEqual([
      'login',
      'mfa_enabled',
      'password_accepted',
      'mfa_failed',
      'recovery_code_used',
      'login',
    ]);
  });

  it('can be filtered and paged', async () => {
    const admin = await staffClient();
    const { user, email } = await createStaff('viewer');
    await admin.delete(`/admin/users/${user.id}/sessions`).expect(204);
    const { body } = await admin
      .get(`/admin/security/events?account=${user.id}&action=sessions_revoked&limit=1`)
      .expect(200);
    expect(body.meta).toMatchObject({ total: 1, limit: 1 });
    expect(body.data).toEqual([expect.objectContaining({ label: email, userName: 'super_admin' })]);
  });

  it('is kept as long as the policy says', async () => {
    const admin = await staffClient();
    const { body } = await admin.get('/admin/security').expect(200);
    expect(body.data).toEqual({ ...POLICY, mfaEnforcedByEnvironment: false, auditRetentionDays: 365 });
    await admin.put('/admin/security', { ...POLICY, auditRetentionDays: 1 }).expect(422);
    await admin.put('/admin/security', { ...POLICY, auditRetentionDays: 60 }).expect(200);
    const label = unique();
    const entry = (days) => ({
      action: 'update',
      resource: 'products',
      label,
      createdAt: new Date(Date.now() - days * 86_400_000),
    });
    await collection('auditlogs').insertMany([entry(59), entry(61)]);
    await purgeAuditLog();
    expect(await eventsOf(label)).toHaveLength(1);
    const { data } = (await admin.get('/admin/security/events?action=policy_updated')).body;
    expect(data[0].changes).toEqual(['auditRetentionDays']);
  });
});

describe('two-factor authentication demanded by the environment', () => {
  it('cannot be switched off in the panel', async () => {
    const { client, account, secret } = await enrolled('administrator');
    const { password } = account;
    env.REQUIRE_ADMIN_MFA = true;
    clearCache();
    expect((await client.get('/admin/security')).body.data).toMatchObject({
      mfaRequired: true,
      mfaEnforcedByEnvironment: true,
    });
    for (const call of [
      client.put('/admin/security', POLICY),
      client.post('/auth/mfa/disable', { password, code: code(secret) }),
    ])
      expect((await call.expect(409)).body.error.code).toBe('mfa_mandatory');
    await client.put('/admin/security', { ...POLICY, mfaRequired: true }).expect(200);
    expect((await signedIn(await createStaff('viewer'))).session.mfa).toBe('setup_required');
  });
});
