import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { MongoClient } from 'mongodb';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PUBLIC_READS } from '../../infrastructure/mongodb/roles.mjs';
import { newPassword, nextWeekday } from './helpers.js';
import { startPublicServer } from './publicServer.js';
import { findMongod, startMongod } from './temporaryMongod.js';

const DATABASE = 'lumen_automotive_test';
const mongod = findMongod();
if (!mongod) console.warn('SKIPPED database roles: mongod was not found. Set MONGOD_PATH to run this test.');

const root = { name: 'root', password: newPassword() };
const visitor = { name: 'lumen_public', password: newPassword() };
const staff = { name: 'lumen_admin', password: newPassword() };
const file = (path) => fileURLToPath(new URL(path, import.meta.url));
const node = (script, args, env) =>
  promisify(execFile)(process.execPath, [file(script), ...args], { env: { ...process.env, ...env } });

describe.skipIf(!mongod)('database roles', () => {
  let database;
  let site;
  let publicClient;
  let adminClient;
  let db;
  let adminDb;
  const uriOf = ({ name, password }, source = DATABASE) =>
    `mongodb://${name}:${password}@${database.host}/${DATABASE}?authSource=${source}`;
  const createUsers = () =>
    node('../../infrastructure/mongodb/create-users.mjs', [], {
      MONGODB_ADMIN_URI: uriOf(root, 'admin'),
      MONGODB_DATABASE: DATABASE,
      LUMEN_PUBLIC_PASSWORD: visitor.password,
      LUMEN_ADMIN_PASSWORD: staff.password,
    });

  beforeAll(async () => {
    database = await startMongod(mongod, root);
    const { stdout, stderr } = await createUsers();
    for (const { password } of [root, visitor, staff]) expect(stdout + stderr).not.toContain(password);
    await createUsers(); // Running it again updates the roles.
    // The admin role is sufficient for migrations, views, indexes and seeds.
    await node('../src/seeds/run.js', [], { MONGODB_URI: uriOf(staff) });
    await node('../src/seeds/run.js', ['--system-only'], { MONGODB_URI: uriOf(staff) });
    publicClient = await new MongoClient(uriOf(visitor)).connect();
    adminClient = await new MongoClient(uriOf(staff)).connect();
    db = publicClient.db(DATABASE);
    adminDb = adminClient.db(DATABASE);
    site = await startPublicServer({ MONGODB_URI: uriOf(visitor) });
  }, 60_000);

  afterAll(async () => {
    await site?.stop();
    await publicClient?.close();
    await adminClient?.close();
    await database?.stop();
  }, 30_000);

  const refused = { codeName: 'Unauthorized' };

  it('lets the public user read published data only', async () => {
    for (const name of PUBLIC_READS) await db.collection(name).findOne();
    expect(await db.collection('public_products').countDocuments()).toBeGreaterThan(0);
    for (const name of [
      'products',
      'pages',
      'settings',
      'media',
      'compatibilities',
      'admins',
      'admin_sessions',
      'admin_password_resets',
      'admin_throttles',
      'roles',
      'auditlogs',
      'customer_notes',
      'notifications',
      'security_policies',
      'requests',
      'bookings',
      'importjobs',
      'archive_users',
    ])
      await expect(db.collection(name).findOne(), name).rejects.toMatchObject(refused);
    await expect(db.listCollections({}, { nameOnly: false }).toArray()).rejects.toMatchObject(refused);
  });

  it('lets the public user change nothing but its own records', async () => {
    const attempts = [
      () => db.collection('products').updateOne({}, { $set: { priceTetri: 1 } }),
      () => db.collection('products').insertOne({ sku: 'X' }),
      () => db.collection('products').deleteMany({}),
      () => db.collection('public_products').updateOne({}, { $set: { priceTetri: 1 } }),
      () => db.collection('admins').insertOne({ email: 'intruder@staff.test' }),
      () => db.collection('requests').updateMany({}, { $set: { status: 'closed' } }),
      () => db.collection('requests').deleteMany({}),
      () => db.collection('bookings').updateMany({}, { $set: { status: 'cancelled' } }),
      () => db.collection('customers').deleteMany({}),
      () => db.collection('revisions').updateOne({}, { $inc: { value: 1 } }),
      () => db.collection('page_previews').insertOne({ page: {} }),
      () => db.collection('public_products').drop(),
      () => db.createCollection('stolen', { viewOn: 'admins', pipeline: [] }),
      () => db.command({ collMod: 'public_products', viewOn: 'admins', pipeline: [] }),
      () =>
        db
          .collection('public_products')
          .aggregate([{ $out: 'stolen' }])
          .toArray(),
      () =>
        db
          .collection('public_products')
          .aggregate([{ $lookup: { from: 'admins', pipeline: [], as: 'admins' } }])
          .toArray(),
    ];
    for (const attempt of attempts) await expect(attempt(), String(attempt)).rejects.toMatchObject(refused);
  });

  it('keeps the admin user inside its own database', async () => {
    await expect(adminClient.db('other').collection('x').findOne()).rejects.toMatchObject(refused);
    await expect(adminClient.db('other').collection('x').insertOne({})).rejects.toMatchObject(refused);
    await expect(adminDb.command({ usersInfo: 1 })).rejects.toMatchObject(refused);
  });

  it('is sufficient for the catalog, inquiries, bookings and accounts of customers', async () => {
    const contact = { name: 'ნინო', phone: '+995 555 12 34 56' };
    for (const path of [
      '/bootstrap?lang=ka',
      '/products',
      '/products/facets',
      '/search?q=oil',
      '/services',
      '/posts',
      '/pages/home',
      '/vehicles/search?q=bmw',
    ])
      expect([path, (await site.get(path)).status]).toEqual([path, 200]);

    const [product] = (await site.get('/products?q=FLT-409')).data;
    const inquiry = await site.post('/inquiries', {
      ...contact,
      items: [{ product: product._id, quantity: 2 }],
    });
    expect(inquiry.status).toBe(201);
    expect(await adminDb.collection('requests').findOne({ number: inquiry.data.number })).toMatchObject({
      name: 'ნინო',
      status: 'new',
    });

    const service = (await site.get('/services')).data.find(({ bookable }) => bookable)._id;
    const date = nextWeekday(1);
    const slots = async () =>
      (await site.get(`/bookings/availability?service=${service}&date=${date}`)).data.slots;
    const { start } = (await slots()).find(({ available }) => available);
    const booking = { ...contact, service, date, startMinute: start };
    let status;
    do ({ status } = await site.post('/bookings', booking));
    while (status === 201);
    expect(status).toBe(409);
    expect(await adminDb.collection('bookings').countDocuments({ date })).toBeGreaterThan(0);

    const account = { name: 'Customer', email: 'customer@customer.test', password: newPassword() };
    expect((await site.post('/auth/register', account)).status).toBe(201);
    expect((await site.post('/auth/login', account)).status).toBe(200);
    expect((await site.post('/auth/forgot-password', { email: account.email })).status).toBe(202);
    await expect
      .poll(() => adminDb.collection('customer_password_resets').countDocuments(), { timeout: 5000 })
      .toBe(1);
    await expect
      .poll(() => adminDb.collection('metrics').countDocuments(), { timeout: 5000 })
      .toBeGreaterThan(0);
  });
});
