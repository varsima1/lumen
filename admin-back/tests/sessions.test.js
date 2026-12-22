/** Session ids, lifetimes and who may end which session. */
import { describe, expect, it } from 'vitest';
import request from 'supertest';
import {
  api,
  app,
  collection,
  createStaff,
  newPassword,
  post,
  signedIn,
  staffClient,
  useDatabase,
} from './helpers.js';
import { code, enrolled, eventsOf, login, newAddress, POLICY, restoreSecurity } from './security.helpers.js';

useDatabase();
restoreSecurity();
const tokenIn = ({ headers }) => /^lumen_admin=([^;]+)/.exec(headers['set-cookie'][0])[1];
const me = async (token) =>
  (await request(app).get(api('/auth/me')).set('Cookie', `lumen_admin=${token}`)).body.data;

describe('session ids', () => {
  it('change with every step of the sign-in, and the previous one stops working', async () => {
    const { account, secret } = await enrolled();
    const { email, password } = account;
    const planted = tokenIn(await login(email, password, newAddress()));
    const first = await login(email, password, newAddress()).set('Cookie', `lumen_admin=${planted}`);
    const pending = tokenIn(first);
    expect(pending).not.toBe(planted);
    expect((await me(planted)).user).toBeNull();

    const verified = await post('/auth/mfa/verify', { code: code(secret) })
      .set('Cookie', `lumen_admin=${pending}`)
      .set('x-csrf-token', first.body.data.csrfToken)
      .expect(200);
    const token = tokenIn(verified);
    expect(token).not.toBe(pending);
    expect(verified.body.data.csrfToken).not.toBe(first.body.data.csrfToken);
    expect((await me(pending)).user).toBeNull();
    expect(await me(token)).toMatchObject({ mfa: 'none', user: { email } });
  });

  it('leave a quarter of an hour for the second step', async () => {
    const { account } = await enrolled();
    const { user } = account;
    await collection('admin_sessions').deleteMany({ account: user._id });
    await signedIn(account);
    const { createdAt, expiresAt } = await collection('admin_sessions').findOne({ account: user._id });
    expect(Math.round((expiresAt - createdAt) / 60_000)).toBe(15);
  });

  it('end after the absolute lifetime, also when the policy became stricter later', async () => {
    const account = await createStaff('viewer');
    const client = await signedIn(account);
    await collection('admin_sessions').updateMany(
      { account: account.user._id },
      { $set: { createdAt: new Date(Date.now() - 2 * 3_600_000) } },
    );
    await client.get('/admin/posts').expect(200);
    await (await staffClient()).put('/admin/security', { ...POLICY, sessionHours: 1 }).expect(200);
    await client.get('/admin/posts').expect(401);
  });

  it('can be closed one by one by the owner', async () => {
    const account = await createStaff('viewer');
    const [first, second] = [await signedIn(account), await signedIn(account)];
    const other = (await first.get('/auth/sessions')).body.data.find(({ current }) => !current);
    await first.delete(`/auth/sessions/${other._id}`).expect(204);
    await second.get('/admin/posts').expect(401);
    await first.get('/admin/posts').expect(200);
    expect((await eventsOf(account.email)).map(({ action }) => action)).toContain('sessions_revoked');
  });

  it('of a super administrator are out of reach for an administrator', async () => {
    const boss = await createStaff('super_admin');
    const session = await signedIn(boss);
    const [{ _id }] = (await session.get('/auth/sessions')).body.data;
    const admin = await staffClient('administrator');
    const path = `/admin/users/${boss.user.id}`;
    await admin.get(`${path}/sessions`).expect(403);
    await admin.delete(`${path}/sessions/${_id}`).expect(403);
    await admin.delete(`${path}/sessions`).expect(403);
    await admin.post(`${path}/reset-mfa`).expect(403);
    await admin.patch(`/admin/staff/${boss.user.id}`, { password: newPassword() }).expect(403);
    await admin.patch(`/admin/staff/${boss.user.id}`, { active: false }).expect(403);
    await session.get('/admin/posts').expect(200);
  });
});

describe('the own account', () => {
  it('cannot skip its password or code through the staff screens', async () => {
    const { client, account } = await enrolled('administrator');
    const { user } = account;
    const own = async (call) => expect((await call.expect(409)).body.error.code).toBe('own_account');
    await own(client.post(`/admin/users/${user.id}/reset-mfa`));
    await own(client.post(`/admin/staff/${user.id}/reset-link`));
    await own(client.patch(`/admin/staff/${user.id}`, { password: newPassword() }));
    await client.patch(`/admin/staff/${user.id}`, { phone: '+995 555 00 00 00' }).expect(200);
  });

  it('cannot give itself more rights', async () => {
    const account = await createStaff('administrator');
    const client = await signedIn(account);
    const roles = (await client.get('/admin/roles')).body.data;
    const idOf = (key) => roles.find((role) => role.key === key)._id;
    const path = `/admin/staff/${account.user.id}`;
    await client.patch(path, { role: idOf('super_admin') }).expect(403);
    await client
      .post('/admin/staff/bulk', { ids: [account.user.id], action: 'set', field: 'role' })
      .expect(422);
    await client.patch(`/admin/roles/${idOf('administrator')}`, { permissions: ['*'] }).expect(422);
    await client.patch(`/admin/roles/${idOf('super_admin')}`, { permissions: [] }).expect(409);
    const { body } = await client.patch(path, { mfa: { enabled: true }, passwordHash: 'x' }).expect(200);
    expect(body.data.mfaEnabled).toBe(false);
    await signedIn(account);
  });

  it('ends other sessions and open reset links when the password changes', async () => {
    const account = await createStaff('viewer');
    const [client, other] = [await signedIn(account), await signedIn(account)];
    const admin = await staffClient();
    const { link } = (await admin.post(`/admin/staff/${account.user.id}/reset-link`).expect(200)).body.data;
    const token = new URL(link).searchParams.get('token');
    const password = newPassword();
    await client.post('/auth/change-password', { currentPassword: 'wrong', password }).expect(422);
    await client.post('/auth/change-password', { currentPassword: account.password, password }).expect(204);
    await client.get('/admin/posts').expect(200);
    await other.get('/admin/posts').expect(401);
    await post('/auth/reset-password', { token, password: newPassword() }).expect(400);
  });
});
