import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import mongoose from 'mongoose';
import { connectDatabase, disconnectDatabase } from '@lumen/server-core/config/database';
import { env } from '../src/config/env.js';
import { migrate } from '../src/config/migrations.js';
import { VIEW_NAMES } from '../src/config/views.js';
import { PUBLIC_READS, PUBLIC_WRITES } from '../../infrastructure/mongodb/roles.mjs';
import { installPhotographs } from '../src/seeds/installPhotographs.js';
import { notifyNewRequests } from '../src/jobs/newRequests.js';
import { unique } from './helpers.js';

const { ObjectId } = mongoose.Types;
const collection = (name) => mongoose.connection.db.collection(name);
const all = (name) => collection(name).find().sort({ _id: 1 }).toArray();
const names = async () =>
  (await mongoose.connection.db.listCollections({}, { nameOnly: true }).toArray()).map(({ name }) => name);

const createdAt = new Date('2026-05-01T10:00:00Z');
const roleId = new ObjectId();
const staffId = new ObjectId();
const customerId = new ObjectId();
const base = { createdAt, updatedAt: createdAt, deletedAt: null, __v: 0, active: true, phone: '' };
const users = [
  {
    ...base,
    _id: staffId,
    kind: 'staff',
    role: roleId,
    email: 'owner@lumen.test',
    name: 'Owner',
    passwordHash: 'hash-1',
    garage: [],
    notes: '',
  },
  {
    ...base,
    _id: customerId,
    kind: 'customer',
    email: 'nino@customer.test',
    name: 'Nino',
    passwordHash: 'hash-2',
    garage: [{ clientId: 'one', generation: new ObjectId(), nickname: 'Daily' }],
    notes: 'Prefers calls after 18:00',
  },
  {
    ...base,
    _id: new ObjectId(),
    kind: 'customer',
    email: 'archived@customer.test',
    name: 'Archived',
    deletedAt: createdAt,
    notes: '',
  },
];
const inquiry = {
  _id: new ObjectId(),
  number: 'INQ-2026-00001',
  type: 'contact',
  status: 'new',
  name: 'Nino',
  phone: '+995555123456',
  message: 'Real question',
  customer: customerId,
  items: [],
  notes: [{ text: 'Call back', author: staffId, at: createdAt }],
  createdAt,
  updatedAt: createdAt,
};

const mediaIds = Object.fromEntries(
  ['chosen', 'drawing', 'replacedDrawing', 'heroDrawing'].map((name) => [name, new ObjectId()]),
);
const legacyMedia = (_id, filename, extra) => ({
  _id,
  kind: 'image',
  filename,
  key: `2026-05/${_id}.webp`,
  url: `/uploads/2026-05/${_id}.webp`,
  mimeType: 'image/webp',
  variants: [],
  folder: 'sample',
  isSample: true,
  ...extra,
});
const media = [
  legacyMedia(mediaIds.chosen, 'our-oil.jpg', { folder: '', isSample: false }),
  legacyMedia(mediaIds.drawing, 'engine-oil-viscosity.png'),
  // Staff uploaded another file into the record of a drawing.
  legacyMedia(mediaIds.replacedDrawing, 'team-photo.jpg'),
  legacyMedia(mediaIds.heroDrawing, 'flt-409.png'),
];
const slug = (value) => ({ ka: value, en: value, ru: value });
const illustrated = (value, image, extra) => ({
  _id: new ObjectId(),
  slug: slug(value),
  status: 'published',
  deletedAt: null,
  image,
  ...extra,
});
const hero = (image) => [
  { id: 'faq-1', type: 'faq', visible: true, data: {} },
  { id: 'hero-1', type: 'hero', visible: true, data: { title: slug('Title'), image } },
];

describe('upgrade of a database of the previous version', () => {
  beforeAll(async () => {
    await connectDatabase(`${env.MONGODB_URI}_legacy`);
    await mongoose.connection.dropDatabase();
    await collection('users').insertMany(users);
    await collection('roles').insertOne({
      _id: roleId,
      key: 'super_admin',
      name: { ka: 'ა', en: 'A', ru: 'А' },
      permissions: ['*'],
      system: true,
    });
    await collection('sessions').insertOne({ user: staffId, tokenHash: 'x' });
    await collection('requests').insertOne(inquiry);
    await collection('metrics').insertOne({
      day: '2026-05-01',
      metric: 'product_view',
      subject: unique(),
      count: 7,
    });
    await collection('notifications').insertOne({
      type: 'inquiry_new',
      permission: 'inquiries:read',
      link: `/admin/inquiries/${inquiry._id}`,
      readBy: [],
      createdAt,
    });
    await collection('media').insertMany(media);
    await collection('categories').insertMany([
      illustrated('engine-oils', mediaIds.chosen, { ancestors: [], attributes: [] }),
      illustrated('batteries', null, { ancestors: [], attributes: [] }),
      illustrated('something-else', null, { ancestors: [], attributes: [] }),
    ]);
    await collection('posts').insertMany([
      illustrated('engine-oil-viscosity', mediaIds.drawing),
      illustrated('brake-wear-signs', mediaIds.replacedDrawing),
    ]);
    await collection('pages').insertOne({
      key: 'home',
      slug: slug('home'),
      status: 'published',
      deletedAt: null,
      sections: hero(null),
      draftSections: hero(String(mediaIds.chosen)),
    });
    await collection('migrations').insertOne({ _id: '001-system-data', appliedAt: createdAt });
    // An earlier attempt stopped after the first account.
    const { kind: _kind, garage: _garage, ...copied } = users[0];
    await collection('admins').insertOne(copied);
    await migrate();
  });
  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await disconnectDatabase();
  });

  it('separates staff from customers and keeps every value', async () => {
    const [admin, ...others] = await all('admins');
    expect(others).toEqual([]);
    expect(admin).toMatchObject({ _id: staffId, role: roleId, passwordHash: 'hash-1', createdAt });
    const customers = await all('customers');
    expect(customers).toHaveLength(2);
    expect(customers[0]).toMatchObject({
      _id: customerId,
      passwordHash: 'hash-2',
      garage: users[1].garage,
      createdAt,
    });
    for (const customer of customers) {
      expect(customer).not.toHaveProperty('kind');
      expect(customer).not.toHaveProperty('notes');
    }
    expect(await all('customer_notes')).toMatchObject([{ _id: customerId, text: users[1].notes }]);
  });

  it('archives the originals unchanged', async () => {
    expect(await all('archive_users')).toEqual(users);
    const existing = await names();
    expect(existing).toContain('archive_sessions');
    expect(existing).not.toContain('users');
  });

  it('does not touch inquiries', async () => {
    expect(await all('requests')).toEqual([inquiry]);
  });

  it('neither notifies about old inquiries nor counts old visits again', async () => {
    await notifyNewRequests();
    const notifications = await all('notifications');
    expect(notifications).toHaveLength(1);
    expect(notifications[0].link).toBe(`/inquiries/${inquiry._id}`);
    expect((await all('metrics'))[0]).toMatchObject({ count: 7, rolledUp: 7 });
  });

  it('adds photographs where nobody chose a picture', async () => {
    const photograph = async (name) =>
      (await collection('media').findOne({ folder: 'photography', filename: `${name}.webp` }))._id;
    const imageOf = async (name, value) => (await collection(name).findOne({ 'slug.en': value })).image;
    expect(await imageOf('categories', 'batteries')).toEqual(await photograph('jump-leads'));
    expect(await imageOf('categories', 'engine-oils')).toEqual(mediaIds.chosen);
    expect(await imageOf('categories', 'something-else')).toBeNull();
    expect(await imageOf('posts', 'engine-oil-viscosity')).toEqual(await photograph('dipstick'));
    expect(await imageOf('posts', 'brake-wear-signs')).toEqual(mediaIds.replacedDrawing);
    const page = await collection('pages').findOne({ key: 'home' });
    expect(page.sections).toEqual(hero(String(await photograph('hero-taillight'))));
    expect(page.draftSections).toEqual(hero(String(mediaIds.chosen)));
    const ids = Object.values(mediaIds);
    expect(
      await collection('media')
        .find({ _id: { $in: ids } })
        .toArray(),
    ).toEqual(expect.arrayContaining(media));
  });

  it('adds no photograph twice and keeps later choices', async () => {
    const before = await all('media');
    await collection('categories').updateOne(
      { 'slug.en': 'batteries' },
      { $set: { image: mediaIds.chosen } },
    );
    await installPhotographs();
    expect(await all('media')).toEqual(before);
    expect((await collection('categories').findOne({ 'slug.en': 'batteries' })).image).toEqual(
      mediaIds.chosen,
    );
  });

  it('can run again, also from two processes at once', async () => {
    const before = [
      await all('customers'),
      await all('admins'),
      await all('migrations'),
      (await names()).sort(),
    ];
    await Promise.all([migrate(), migrate()]);
    const after = [
      await all('customers'),
      await all('admins'),
      await all('migrations'),
      (await names()).sort(),
    ];
    expect(after).toEqual(before);
  });
});

describe('database roles', () => {
  it('name exactly the views that exist', () => {
    expect(PUBLIC_READS.filter((name) => !['revisions', 'page_previews'].includes(name))).toEqual(VIEW_NAMES);
    expect(Object.keys(PUBLIC_WRITES).filter((name) => VIEW_NAMES.includes(name))).toEqual([]);
  });
});
