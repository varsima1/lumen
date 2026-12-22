import { beforeAll, describe, expect, it } from 'vitest';
import { staffClient, text, unique, useDatabase } from './helpers.js';
import { usePublicServer } from './publicServer.js';

useDatabase();
const site = usePublicServer();
let admin;
let brand;
beforeAll(async () => {
  admin = await staffClient();
  brand = (await admin.post('/admin/brands', { name: `Brand ${unique()}`, status: 'published' }).expect(201))
    .body.data;
});
const createCategory = async (extra) =>
  (
    await admin
      .post('/admin/categories', { name: text(`კატეგორია ${unique()}`), status: 'published', ...extra })
      .expect(201)
  ).body.data;
const productInput = (category, extra) => ({
  name: text(`პროდუქტი ${unique()}`),
  sku: `T-${unique()}`.toUpperCase(),
  brand: brand._id,
  category,
  priceTetri: 12_345,
  status: 'published',
  availability: 'in_stock',
  ...extra,
});

describe('categories and products', () => {
  it('validates product characteristics against the category', async () => {
    const category = await createCategory({
      attributes: [{ key: 'thickness', label: text('სისქე'), type: 'number', required: true }],
    });
    const missing = await admin.post('/admin/products', productInput(category._id)).expect(422);
    expect(missing.body.error.fields).toEqual({ 'attributes.thickness': 'required' });
    const wrong = await admin
      .post(
        '/admin/products',
        productInput(category._id, { attributes: [{ key: 'thickness', value: 'thick' }] }),
      )
      .expect(422);
    expect(wrong.body.error.fields).toEqual({ 'attributes.thickness': 'invalid' });
    await admin
      .post('/admin/products', productInput(category._id, { attributes: [{ key: 'thickness', value: 12 }] }))
      .expect(201);
  });

  it('creates, publishes, edits, archives and restores a product', async () => {
    const category = await createCategory();
    const { data: product } = (await admin.post('/admin/products', productInput(category._id)).expect(201))
      .body;
    const path = `/products/${product.slug.en}`;
    await site.becomes(path, 200);
    await admin.patch(`/admin/products/${product._id}`, { status: 'draft' }).expect(200);
    await site.becomes(path, 404);
    await admin
      .patch(`/admin/products/${product._id}`, { status: 'published', salePriceTetri: 10_000 })
      .expect(200);
    await site.eventually(path, ({ data }) => data?.salePriceTetri).toBe(10_000);
    await admin.delete(`/admin/products/${product._id}`).expect(204);
    await site.becomes(path, 404);
    await admin.post(`/admin/products/${product._id}/restore`).expect(200);
    await site.becomes(path, 200);
  });

  it('makes every number, approval and specification searchable', async () => {
    const category = await createCategory({
      attributes: [
        {
          key: 'media',
          label: text('მასალა'),
          type: 'select',
          options: [{ value: 'cf', label: { ka: 'ქაღალდი', en: 'Cellulose', ru: 'Целлюлоза' } }],
        },
      ],
    });
    const code = unique();
    const input = productInput(category._id, {
      barcode: `48600${Date.now()}`,
      oemNumbers: [`OEM ${code}-1`],
      attributes: [{ key: 'media', value: 'cf' }],
      approvals: [{ standard: `XQ ${code}.5`, level: 'claims' }],
      specifications: [{ label: text('შუასადები'), value: text(`Nitrile${code}`) }],
    });
    await admin.post('/admin/products', input).expect(201);
    for (const q of [input.barcode, `oem${code}1`, `XQ ${code}.5`, `nitrile${code}`])
      await site
        .eventually(`/search?q=${encodeURIComponent(q)}`, ({ data }) => data?.[0]?.sku)
        .toBe(input.sku);
    const suggested = (await site.get(`/search/suggestions?q=${input.barcode}`)).data.products[0];
    expect(suggested).toMatchObject({ sku: input.sku, priceTetri: 12_345, availability: 'in_stock' });
    expect(suggested.images).toEqual([]);

    const byLabel = `/products?category=${category.slug.en}&q=`;
    await site.eventually(`${byLabel}целлюлоза`, ({ data }) => data?.length).toBe(1);
    const [attribute] = category.attributes;
    attribute.options[0].label.en = 'Paperboard';
    await admin.patch(`/admin/categories/${category._id}`, { attributes: [attribute] }).expect(200);
    await site.eventually(`${byLabel}paperboard`, ({ data }) => data?.length).toBe(1);
  });

  it('refuses a sale price that is not lower, a duplicate SKU and an unsupported approval', async () => {
    const category = await createCategory();
    const input = productInput(category._id);
    await admin.post('/admin/products', { ...input, salePriceTetri: 20_000 }).expect(422);
    await admin
      .post('/admin/products', { ...input, approvals: [{ standard: 'MB 229.5', level: 'approved' }] })
      .expect(422);
    await admin.post('/admin/products', input).expect(201);
    const { body } = await admin.post('/admin/products', { ...input, name: text('სხვა') });
    expect(body.error.code).toBe('already_exists');
  });

  it('protects a category that is in use and explains why', async () => {
    const category = await createCategory();
    await admin.post('/admin/products', productInput(category._id)).expect(201);
    const { body } = await admin.delete(`/admin/categories/${category._id}`).expect(409);
    expect(body.error).toMatchObject({
      code: 'record_in_use',
      details: { usages: [{ name: 'products', count: 1 }] },
    });
  });

  it('does not allow a category inside itself', async () => {
    const parent = await createCategory();
    const child = await createCategory({ parent: parent._id });
    const { body } = await admin.patch(`/admin/categories/${parent._id}`, { parent: child._id }).expect(422);
    expect(body.error.fields.parent).toBe('circular_parent');
  });

  it('changes several records at once', async () => {
    const category = await createCategory();
    const ids = [];
    for (let index = 0; index < 3; index += 1)
      ids.push((await admin.post('/admin/products', productInput(category._id))).body.data._id);
    const { body } = await admin
      .post('/admin/products/bulk', { ids, action: 'set', field: 'status', value: 'draft' })
      .expect(200);
    expect(body.data).toEqual({ succeeded: 3, failed: [] });
    expect((await admin.get(`/admin/products?category=${category._id}&status=draft`)).body.meta.total).toBe(
      3,
    );
  });

  it('reports the records of a bulk change that failed', async () => {
    const category = await createCategory();
    await admin.post('/admin/products', productInput(category._id)).expect(201);
    const empty = await createCategory();
    const { body } = await admin
      .post('/admin/categories/bulk', { ids: [category._id, empty._id], action: 'archive' })
      .expect(200);
    expect(body.data).toMatchObject({ succeeded: 1, failed: [{ id: category._id, code: 'record_in_use' }] });
    await admin.post('/admin/categories/bulk', { ids: [empty._id], action: 'constructor' }).expect(422);
  });

  it('does not restore a product whose category is archived', async () => {
    const category = await createCategory();
    const product = (await admin.post('/admin/products', productInput(category._id)).expect(201)).body.data;
    await admin.delete(`/admin/products/${product._id}`).expect(204);
    await admin.delete(`/admin/categories/${category._id}`).expect(204);
    const { body } = await admin.post(`/admin/products/${product._id}/restore`).expect(409);
    expect(body.error).toMatchObject({ code: 'parent_archived', details: { paths: ['category'] } });
    await admin.post(`/admin/categories/${category._id}/restore`).expect(200);
    await admin.post(`/admin/products/${product._id}/restore`).expect(200);
  });

  it('refuses dotted and operator keys and sorts by known fields only', async () => {
    const category = await createCategory();
    for (const extra of [{ 'name.en': 'x' }, { $set: { sku: 'x' } }]) {
      const { body } = await admin.patch(`/admin/categories/${category._id}`, extra).expect(400);
      expect(body.error.code).toBe('malformed_request');
    }
    for (const sort of ['constructor', '__proto__', '$where', '-nothing'])
      await admin.get(`/admin/products?sort=${sort}&limit=1`).expect(200);
  });

  it('keeps the old address working after a change', async () => {
    const category = await createCategory();
    const { data: product } = (await admin.post('/admin/products', productInput(category._id)).expect(201))
      .body;
    const slug = `renamed-${unique()}`;
    await admin.patch(`/admin/products/${product._id}`, { slug: { ...product.slug, en: slug } }).expect(200);
    const { body } = await admin.get(`/admin/redirects?q=${product.slug.en}`).expect(200);
    expect(body.data.map(({ to }) => to)).toContain(`/en/products/${slug}`);
  });
});
