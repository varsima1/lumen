import { beforeAll, describe, expect, it } from 'vitest';
import { Product } from '@lumen/server-core/modules/products/product.model';
import { Setting } from '@lumen/server-core/modules/settings/setting.model';
import { changeRecord, collection, get, useDatabase } from './helpers.js';

useDatabase();

const leaks = async (view, path) => collection(view).countDocuments({ [path]: { $exists: true } });

describe('published views', () => {
  it.each([
    ['public_products', ['stock', 'trackStock', 'lowStockThreshold', 'variants.stock']],
    ['public_pages', ['draftSections']],
    ['public_media', ['key', 'variants.key', 'folder', 'mimeType']],
    ['public_settings', ['notificationEmail', 'booking.closedDates.reason', 'createdAt']],
    ['public_compatibilities', ['adminNotes', 'verifiedBy']],
    ['public_vehicle_specifications', ['notes']],
    ['booking_load', ['_id', 'name', 'phone', 'customer', 'message']],
    ['customer_requests', ['name', 'phone', 'email', 'notes', 'message']],
    ['customer_bookings', ['name', 'phone', 'notes', 'message']],
  ])('%s contains none of its private fields', async (view, fields) => {
    for (const field of fields) expect([field, await leaks(view, field)]).toEqual([field, 0]);
  });

  it('have something to hide', async () => {
    expect(await collection('products').countDocuments({ stock: { $exists: true } })).toBeGreaterThan(0);
    expect(await collection('compatibilities').countDocuments({ adminNotes: { $ne: '' } })).toBeGreaterThan(
      0,
    );
    expect(await collection('pages').countDocuments({ draftSections: { $ne: [] } })).toBeGreaterThan(0);
  });

  it('are what the models read', () => {
    expect(Product.collection.name).toBe('public_products');
    expect(Setting.collection.name).toBe('public_settings');
  });
});

describe('unpublished records', () => {
  const sku = { sku: 'FLT-409' };
  let slug;
  beforeAll(async () => {
    slug = (await collection('products').findOne(sku)).slug.en;
  });

  it.each([{ status: 'draft' }, { deletedAt: new Date() }])('hides a product with %j', async (changes) => {
    await changeRecord('products', sku, changes);
    await get(`/products/${slug}`).expect(404);
    expect(await collection('public_products').countDocuments(sku)).toBe(0);
    await changeRecord('products', sku, { status: 'published', deletedAt: null });
    await get(`/products/${slug}`).expect(200);
  });

  it('hides products of an unpublished brand or category without an error', async () => {
    const { brand, category } = await collection('products').findOne(sku);
    for (const [name, _id] of [
      ['brands', brand],
      ['categories', category],
    ]) {
      await changeRecord(name, { _id }, { status: 'draft' });
      await get(`/products/${slug}`).expect(404);
      const { body } = await get('/products?q=FLT-409').expect(200);
      expect(body.data.map((item) => item.sku)).not.toContain('FLT-409');
      await changeRecord(name, { _id }, { status: 'published' });
    }
  });

  it('hides future posts, finished offers and hidden page sections', async () => {
    const post = await collection('posts').findOne({ status: 'published' });
    await changeRecord('posts', { _id: post._id }, { publishedAt: new Date(Date.now() + 86_400_000) });
    await get(`/posts/${post.slug.en}`).expect(404);
    await changeRecord('posts', { _id: post._id }, { publishedAt: post.publishedAt });

    const offer = await collection('offers').findOne({ status: 'published' });
    await changeRecord('offers', { _id: offer._id }, { endsAt: new Date('2020-01-01') });
    expect(await collection('public_offers').countDocuments({ _id: offer._id })).toBe(0);
    await changeRecord('offers', { _id: offer._id }, { endsAt: null });

    const total = (await collection('pages').findOne({ key: 'home' })).sections.length;
    await changeRecord('pages', { key: 'home' }, { 'sections.0.visible': false });
    expect((await collection('public_pages').findOne({ key: 'home' })).sections).toHaveLength(total - 1);
    await changeRecord('pages', { key: 'home' }, { 'sections.0.visible': true });
  });
});
