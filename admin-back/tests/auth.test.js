import { describe, expect, it } from 'vitest';
import request from 'supertest';
import {
  api,
  app,
  collection,
  createStaff,
  get,
  newPassword,
  post,
  roleId,
  signedIn,
  staffClient,
  unique,
  useDatabase,
} from './helpers.js';

useDatabase();

describe('sessions', () => {
  it('uses an own HttpOnly cookie and gives the same answer for unknown and wrong credentials', async () => {
    const { email, password } = await createStaff('administrator');
    const wrong = await post('/auth/login', { email, password: 'wrong-password' }).expect(401);
    const unknown = await post('/auth/login', { email: 'nobody@staff.test', password }).expect(401);
    expect(wrong.body).toEqual(unknown.body);
    const { headers, body } = await post('/auth/login', { email, password }).expect(200);
    expect(headers['set-cookie'][0]).toMatch(/^lumen_admin=.*HttpOnly.*SameSite=/i);
    expect(JSON.stringify(body)).not.toMatch(/passwordHash|argon2|secret/);
    expect(body.data).toMatchObject({ mfa: 'none', user: { email, role: { key: 'administrator' } } });
  });

  it('answers signed-out visitors without an error', async () => {
    const { body, headers } = await get('/auth/me').expect(200);
    expect(body.data).toEqual({ user: null, csrfToken: null, mfa: 'none' });
    expect(headers['x-robots-tag']).toContain('noindex');
  });

  it('requires the CSRF token for changes', async () => {
    const client = await staffClient();
    const { body } = await client.agent.post(api('/admin/brands')).send({ name: 'No token' }).expect(403);
    expect(body.error.code).toBe('invalid_csrf_token');
  });

  it('ends sessions when an account is disabled', async () => {
    const admin = await staffClient();
    const account = await createStaff('content_manager');
    const editor = await signedIn(account);
    await admin.patch(`/admin/staff/${account.user.id}`, { active: false }).expect(200);
    await editor.get('/admin/posts').expect(401);
  });

  it('resets a password with a link that works once', async () => {
    const admin = await staffClient();
    const { user, email } = await createStaff('content_manager');
    const { body } = await admin.post(`/admin/staff/${user.id}/reset-link`).expect(200);
    const link = new URL(body.data.link);
    expect(link.origin + link.pathname).toBe('http://localhost:5174/reset-password');
    const token = link.searchParams.get('token');
    const password = newPassword();
    await post('/auth/reset-password', { token, password }).expect(204);
    await signedIn({ email, password });
    await post('/auth/reset-password', { token, password }).expect(400);
  });

  it('lists and closes sessions, one by one and all together', async () => {
    const account = await createStaff('content_manager');
    const [first, second, third] = [
      await signedIn(account),
      await signedIn(account),
      await signedIn(account),
    ];
    const list = (await first.get('/auth/sessions').expect(200)).body.data;
    expect(list).toHaveLength(3);
    expect(list.filter(({ current }) => current)).toHaveLength(1);
    expect(JSON.stringify(list)).not.toMatch(/token/i);

    const admin = await staffClient();
    const sessions = (await admin.get(`/admin/users/${account.user.id}/sessions`).expect(200)).body.data;
    const other = list.find(({ current }) => !current);
    expect(sessions.map(({ _id }) => _id)).toContain(other._id);
    await admin.delete(`/admin/users/${account.user.id}/sessions/${other._id}`).expect(204);
    await admin.delete(`/auth/sessions/${sessions[0]._id}`).expect(404);
    expect((await first.get('/auth/sessions')).body.data).toHaveLength(2);
    await admin.delete(`/admin/users/${account.user.id}/sessions`).expect(204);
    for (const client of [first, second, third]) await client.get('/admin/posts').expect(401);
  });

  it('ends a session after the idle time of the policy', async () => {
    const account = await createStaff('content_manager');
    const client = await signedIn(account);
    const lastSeenAt = new Date(Date.now() - 3 * 60 * 60_000);
    await collection('admin_sessions').updateMany({ account: account.user._id }, { $set: { lastSeenAt } });
    await client.get('/admin/posts').expect(401);
  });
});

describe('permissions', () => {
  it('keeps visitors and customers out', async () => {
    await get('/admin/products').expect(401);
    await get('/openapi.json').expect(401);
    const email = `${unique()}@customer.test`;
    const { passwordHash } = await collection('admins').findOne({ passwordHash: { $exists: true } });
    await collection('customers').insertOne({ email, name: 'Customer', passwordHash, active: true });
    await post('/auth/login', { email, password: newPassword() }).expect(401);
    await post('/auth/register', { email, name: 'x', password: newPassword() }).expect(404);
  });

  it('applies the role on the server', async () => {
    const editor = await staffClient('content_manager');
    await editor.get('/admin/products').expect(200);
    await editor.post('/admin/products', { sku: 'X' }).expect(403);
    for (const path of ['staff', 'settings', 'inquiries', 'security', 'security/events'])
      await editor.get(`/admin/${path}`).expect(403);
  });

  it('does not let an administrator create, reset or restore a super administrator', async () => {
    const admin = await staffClient('administrator');
    const superAdmin = await createStaff('super_admin');
    const { body } = await admin
      .post('/admin/staff', {
        name: 'Escalation',
        email: `${unique()}@staff.test`,
        password: newPassword(),
        role: await roleId('super_admin'),
      })
      .expect(403);
    expect(body.error.code).toBe('insufficient_privileges');
    await admin.post(`/admin/staff/${superAdmin.user.id}/reset-link`).expect(403);
    await admin.post(`/admin/users/${superAdmin.user.id}/reset-mfa`).expect(403);
    await admin.delete(`/admin/users/${superAdmin.user.id}/sessions`).expect(403);

    await (await staffClient()).delete(`/admin/staff/${superAdmin.user.id}`).expect(204);
    await admin.post(`/admin/staff/${superAdmin.user.id}/restore`).expect(403);
  });

  it('never sends password hashes or authenticator secrets', async () => {
    const admin = await staffClient();
    const { text } = await admin.get('/admin/staff?limit=200').expect(200);
    expect(text).not.toMatch(/passwordHash|recoveryCodes|pendingSecret|"secret"/);
  });
});

describe('panel', () => {
  it('delivers settings and texts before the sign-in', async () => {
    const { data } = (await get('/bootstrap?lang=en').expect(200)).body;
    expect(data).toEqual({ settings: expect.any(Object), translations: expect.any(Object) });
    expect(data.settings).not.toHaveProperty('notificationEmail');
  });

  it('shows the API documentation to staff and keeps search engines out', async () => {
    const admin = await staffClient();
    const { body } = await admin.get('/openapi.json').expect(200);
    expect(Object.keys(body.paths).length).toBeGreaterThan(30);
    await admin.agent.get(api('/docs/')).expect(200).expect('content-type', /html/);
    const { text, headers } = await request(app).get('/robots.txt').expect(200);
    expect(text).toContain('Disallow: /');
    expect(headers['x-robots-tag']).toContain('noindex');
  });
});
