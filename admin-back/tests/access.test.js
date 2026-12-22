/** Checks of every registered route, so that a new one cannot be added without protection. */
import { beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { startPublicServer } from './publicServer.js';
import { Role } from '../src/modules/staff/staff.models.js';
import {
  api,
  app,
  collection,
  createStaff,
  newPassword,
  signedIn,
  staffClient,
  text,
  unique,
  useDatabase,
} from './helpers.js';

useDatabase();

const ID = '0123456789abcdef01234567';
const WITHOUT_SESSION = [
  'GET /health',
  'GET /bootstrap',
  'GET /auth/me',
  'POST /auth/login',
  'POST /auth/forgot-password',
  'POST /auth/reset-password',
];
const BEFORE_SECOND_FACTOR = [
  'POST /auth/logout',
  'POST /auth/mfa/setup',
  'POST /auth/mfa/enable',
  'POST /auth/mfa/verify',
];
/** Open to every member of staff; what they contain depends on the permissions. */
const WITHOUT_PERMISSION = ['GET /meta', 'GET /search', 'GET /notifications', 'POST /notifications/read'];

function collectRoutes(router, prefix = '') {
  return router.listRoutes().flatMap(({ path, methods, router: nested }) => {
    if (typeof path !== 'string') throw new Error(`Describe the route ${path} in this test`);
    const full = `${prefix}${path === '/' ? '' : path}`;
    if (nested) return collectRoutes(nested, full);
    // Express answers HEAD with the handlers of GET.
    return methods
      .map((method) => method.toUpperCase())
      .filter((method) => method !== 'HEAD')
      .map((method) => ({ method, path: full.replace(/:\w+/g, ID) }));
  });
}

const PREFIX = '/api/v1';
const routes = [
  ...collectRoutes(app.router)
    .filter(({ path }) => path.startsWith(`${PREFIX}/`))
    .map(({ method, path }) => ({ method, path: path.slice(PREFIX.length) })),
  // Middleware without a route of its own.
  { method: 'GET', path: '/docs/' },
];
const nameOf = ({ method, path }) => `${method} ${path}`;
const except = (...names) => routes.filter((route) => !names.flat().includes(nameOf(route)));
const adminRoutes = routes.filter(({ path }) => path.startsWith('/admin/'));
const isWrite = ({ method }) => method !== 'GET';

/** Answers as `['GET /path', status, code]`, which name the route in a failed comparison. */
async function answers(list, send) {
  const results = [];
  for (const route of list) {
    const { status, body } = await send(route);
    results.push([nameOf(route), status, body.error?.code]);
  }
  return results;
}
const all = (list, status, code) => list.map((route) => [nameOf(route), status, code]);
const visitor = (cookie) => (route) => {
  const call = request(app)[route.method.toLowerCase()](api(route.path));
  return cookie ? call.set('Cookie', cookie) : call;
};
const staff = (client) => (route) => client[route.method.toLowerCase()](route.path);

describe('every route', () => {
  it('is found by this test', () => {
    const names = routes.map(nameOf);
    for (const name of [...WITHOUT_SESSION, ...BEFORE_SECOND_FACTOR]) expect(names).toContain(name);
    for (const name of WITHOUT_PERMISSION) expect(names).toContain(name.replace(' ', ' /admin'));
    expect(names).toContain(`DELETE /admin/users/${ID}/sessions/${ID}`);
    expect(adminRoutes.length).toBeGreaterThan(120);
  });

  it('answers 401 without a session', async () => {
    const guarded = except(WITHOUT_SESSION);
    expect(await answers(guarded, visitor())).toEqual(all(guarded, 401, 'authentication_required'));
  });

  it('ignores the session of a customer, under either cookie name', async () => {
    const site = await startPublicServer();
    let token;
    try {
      const email = `${unique()}@customer.test`;
      const response = await fetch(`${site.origin}/auth/register`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ name: 'Customer', email, password: newPassword() }),
      });
      expect(response.status).toBe(201);
      token = /^lumen_customer=([^;]+)/.exec(response.headers.get('set-cookie'))[1];
    } finally {
      await site.stop();
    }
    const cookie = `lumen_customer=${token}; lumen_admin=${token}`;
    const guarded = except(WITHOUT_SESSION);
    expect(await answers(guarded, visitor(cookie))).toEqual(all(guarded, 401, 'authentication_required'));
  });

  it('answers 403 until the second factor is done', async () => {
    const account = await createStaff('super_admin', { mfa: { enabled: true } });
    const client = await signedIn(account);
    expect(client.session.mfa).toBe('verify_required');
    const guarded = except(WITHOUT_SESSION, BEFORE_SECOND_FACTOR);
    expect(await answers(guarded, staff(client))).toEqual(all(guarded, 403, 'mfa_required'));
  });

  it('refuses every change without the CSRF token', async () => {
    const { agent } = await staffClient();
    const writes = except(WITHOUT_SESSION).filter(isWrite);
    const send = ({ method, path }) => agent[method.toLowerCase()](api(path));
    expect(await answers(writes, send)).toEqual(all(writes, 403, 'invalid_csrf_token'));
  });
});

describe('every administrative route', () => {
  const guarded = adminRoutes.filter(
    (route) => !WITHOUT_PERMISSION.includes(nameOf(route).replace(' /admin', ' ')),
  );

  it('needs a permission', async () => {
    const key = `none_${'abcdefghij'[Date.now() % 10]}`;
    await Role.create({ key, name: text('No access'), permissions: [] });
    const client = await staffClient(key);
    expect(await answers(guarded, staff(client))).toEqual(all(guarded, 403, 'forbidden'));
  });

  it('refuses changes to a viewer', async () => {
    const client = await staffClient('viewer');
    const writes = guarded.filter(isWrite);
    expect(await answers(writes, staff(client))).toEqual(all(writes, 403, 'forbidden'));
  });
});

describe('drafts', () => {
  let site;
  beforeAll(async () => {
    site = await startPublicServer();
    return () => site.stop();
  });

  it('stay invisible to the public, also with a staff cookie', async () => {
    const account = await createStaff('super_admin');
    const login = await request(app).post(api('/auth/login')).send(account).expect(200);
    const cookie = login.headers['set-cookie'][0].split(';')[0];
    const word = `draft${unique()}`;
    const title = `hidden${unique()}`;
    const records = [
      ['products', { sku: word, name: text(title), search: { text: word, tokens: [word] } }],
      ['posts', { title: text(title), kind: 'article' }],
      ['services', { name: text(title) }],
      ['pages', { title: text(title), sections: [] }],
    ];
    for (const [name, fields] of records)
      await collection(name).insertOne({
        ...fields,
        slug: { ka: word, en: word, ru: word },
        status: 'draft',
        deletedAt: null,
      });
    const read = (path) => fetch(`${site.origin}${path}`, { headers: { cookie } });
    for (const [name] of records)
      expect([name, (await read(`/${name}/${word}`)).status]).toEqual([name, 404]);
    for (const path of [
      '/products?limit=100',
      `/products?q=${word}`,
      `/search?q=${word}`,
      '/posts',
      '/services',
    ]) {
      const response = await read(path);
      expect([path, response.status]).toEqual([path, 200]);
      expect(await response.text(), path).not.toContain(title);
    }
  });
});
