import { describe, expect, it, vi } from 'vitest';
import { mailer } from '../src/config/mailer.js';
import {
  api,
  collection,
  customer,
  get,
  newPassword,
  post,
  registered,
  signedIn,
  useDatabase,
} from './helpers.js';

useDatabase();

describe('customer sessions', () => {
  it('uses its own HttpOnly cookie and never returns the password hash', async () => {
    const { account } = await registered();
    const { headers, body } = await post('/auth/login', account).expect(200);
    expect(headers['set-cookie'][0]).toMatch(/^lumen_customer=.*HttpOnly.*SameSite=Lax/i);
    expect(JSON.stringify(body)).not.toMatch(/passwordHash|argon2/);
    expect(headers['cache-control']).toBe('no-store');
  });

  it('gives the same answer for unknown and wrong credentials', async () => {
    const { account } = await registered();
    const wrong = await post('/auth/login', { ...account, password: 'wrong-password' }).expect(401);
    const unknown = await post('/auth/login', customer()).expect(401);
    expect(wrong.body).toEqual(unknown.body);
  });

  it('requires the CSRF token for changes and ends all sessions on request', async () => {
    const client = await registered();
    const second = await signedIn(client.account);
    const { body } = await client.agent.patch(api('/auth/profile')).send({ name: 'No token' }).expect(403);
    expect(body.error.code).toBe('invalid_csrf_token');
    await client.patch('/auth/profile', { name: 'New name' }).expect(200);
    await client.post('/auth/logout-all').expect(204);
    expect((await second.get('/auth/me')).body.data).toBeNull();
  });

  it('keeps the garage and the profile', async () => {
    const client = await registered();
    const vehicles = [{ clientId: 'one', generation: 'a'.repeat(24), year: 2020, nickname: 'Daily' }];
    await client.put('/auth/garage', { vehicles }).expect(200);
    expect((await client.get('/auth/me')).body.data.garage[0]).toMatchObject(vehicles[0]);
  });

  it('ignores privileges in a registration', async () => {
    const { account } = await registered(customer({ kind: 'staff', role: 'a'.repeat(24), active: true }));
    const stored = await collection('customers').findOne({ email: account.email });
    expect(stored).not.toHaveProperty('role');
    expect(stored).not.toHaveProperty('kind');
    expect(await collection('admins').countDocuments({ email: account.email })).toBe(0);
  });

  it('has no administration API', async () => {
    const client = await registered();
    await client.get('/admin/products').expect(404);
    await client.get('/openapi.json').expect(404);
  });
});

describe('passwords', () => {
  it('answers immediately and identically whether or not the account exists', async () => {
    const { account } = await registered();
    let deliver;
    const sendMail = vi
      .spyOn(mailer, 'sendMail')
      .mockReturnValue(new Promise((resolve) => (deliver = resolve)));
    const known = await post('/auth/forgot-password', { email: account.email }).expect(202);
    const unknown = await post('/auth/forgot-password', { email: customer().email }).expect(202);
    expect(known.body).toEqual(unknown.body);
    await expect.poll(() => sendMail.mock.calls.length).toBe(1);
    deliver(true);

    const [{ text }] = sendMail.mock.calls[0];
    const token = new URL(/https?:\S+/.exec(text)[0]).searchParams.get('token');
    const password = newPassword();
    await post('/auth/reset-password', { token, password }).expect(204);
    await post('/auth/reset-password', { token, password }).expect(400);
    await signedIn({ email: account.email, password });
    sendMail.mockRestore();
  });

  it('needs the current password for a change and signs other devices out', async () => {
    const client = await registered();
    const other = await signedIn(client.account);
    const password = newPassword();
    const { body } = await client
      .post('/auth/change-password', { currentPassword: 'wrong-password', password })
      .expect(422);
    expect(body.error.fields).toEqual({ currentPassword: 'invalid_password' });
    await client
      .post('/auth/change-password', { currentPassword: client.account.password, password })
      .expect(204);
    expect((await client.get('/auth/me')).body.data).not.toBeNull();
    expect((await other.get('/auth/me')).body.data).toBeNull();
  });
});

describe('sign-in limiter', () => {
  it('stops repeated failures without blocking other requests', async () => {
    let status;
    for (let attempt = 0; attempt < 12 && status !== 429; attempt += 1)
      ({ status } = await post('/auth/login', {
        email: 'guess@customer.test',
        password: `guess-${attempt}`,
      }));
    expect(status).toBe(429);
    await get('/products?limit=1').expect(200);
  });
});
