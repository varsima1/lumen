import { beforeAll, describe, expect, it } from 'vitest';
import { api, collection, staffClient, unique, useDatabase } from './helpers.js';

useDatabase();
let admin;
beforeAll(async () => {
  admin = await staffClient();
});

const send = (client, dataset, content, name = 'data.csv') =>
  client.agent
    .post(api('/admin/imports'))
    .set('x-csrf-token', client.session.csrfToken)
    .field('dataset', dataset)
    .attach('file', Buffer.from(content), name);
const start = async (...args) => (await send(admin, ...args).expect(201)).body.data;
const request = (job, options) =>
  admin.post(`/admin/imports/${job._id}/run`, { mapping: job.mapping, ...options });

async function run(job, options) {
  await request(job, options).expect(202);
  for (;;) {
    const { data } = (await admin.get(`/admin/imports/${job._id}`)).body;
    if (['completed', 'failed'].includes(data.status)) return data;
    await new Promise((resolve) => setTimeout(resolve, 30));
  }
}
const check = (job, mode = 'upsert') => run(job, { mode, dryRun: true });
/** Checks and then imports, as the panel does. */
async function apply(job, mode = 'upsert') {
  const preview = await check(job, mode);
  const result = await run(job, { mode, dryRun: false });
  expect(result.counts).toEqual(preview.counts);
  return result;
}
const download = async (path) =>
  (
    await admin.agent
      .get(api(path))
      .buffer()
      .parse((res, done) => {
        const chunks = [];
        res.on('data', (chunk) => chunks.push(chunk)).on('end', () => done(null, Buffer.concat(chunks)));
      })
      .expect(200)
  ).body;

const DATASETS = [
  'products',
  'prices',
  'inventory',
  'oem',
  'brands',
  'categories',
  'vehicles',
  'compatibility',
  'specifications',
  'product_specifications',
  'translations',
];

describe('imports', () => {
  it('checks first, then imports, and reports every wrong row', async () => {
    const sku = `IMP-${unique()}`.toUpperCase();
    const job = await start(
      'products',
      `sku,name_ka,name_en,brand,category,price,status\n${sku},ახალი ზეთი,New oil,lumen-pro,gear-oils,45.50,published\nBAD-1,ცუდი,Bad,no-such-brand,gear-oils,10,published\n`,
    );
    expect(job).toMatchObject({ total: 2, status: 'ready', previewed: false });
    expect(job).not.toHaveProperty('mode');

    const preview = await check(job);
    expect(preview.counts).toMatchObject({ created: 1, failed: 1 });
    expect(preview.previewed).toBe(true);
    expect(preview.rowErrors[0]).toMatchObject({ row: 3, column: 'brand', code: 'not_found' });
    expect(await collection('products').countDocuments({ sku })).toBe(0);

    await run(job, { mode: 'upsert', dryRun: false });
    expect(await collection('products').findOne({ sku })).toMatchObject({
      priceTetri: 4550,
      status: 'published',
    });
    expect((await download(`/admin/imports/${job._id}/errors`)).toString()).toContain('no-such-brand');
    expect((await download(`/admin/imports/${job._id}/errors?format=xlsx`)).subarray(0, 2).toString()).toBe(
      'PK',
    );
  });

  it('never overwrites without a chosen mode and a check of exactly this import', async () => {
    const job = await start('brands', `name,country\nNordvik,Changed\nBrand ${unique()},Georgia\n`);
    const { body } = await request(job, { dryRun: true }).expect(422);
    expect(body.error.fields).toEqual({ mode: 'required' });
    const refused = async (options) =>
      (await request(job, { dryRun: false, ...options }).expect(409)).body.error.code;
    expect(await refused({ mode: 'upsert' })).toBe('preview_required');

    expect((await check(job, 'upsert')).counts).toMatchObject({ created: 1, updated: 1, skipped: 0 });
    expect((await check(job, 'create')).counts).toMatchObject({ created: 1, updated: 0, skipped: 1 });
    expect(await refused({ mode: 'upsert' })).toBe('preview_required');
    expect(await refused({ mode: 'create', mapping: { name: 'name' } })).toBe('preview_required');
    await run(job, { mode: 'create', dryRun: false });
    expect((await collection('brands').findOne({ name: 'Nordvik' })).country).toBe('Norway');
    // A finished import needs a new check, too.
    expect(await refused({ mode: 'create' })).toBe('preview_required');
  });

  it('maps columns with other names and finds duplicates inside the file', async () => {
    const name = `Brand ${unique()}`;
    const job = await start('brands', `Marke;Land\n${name};Austria\n${name};Italy\n`);
    expect(job.mapping).toEqual({});
    const unmapped = await request(job, { mode: 'upsert', dryRun: true }).expect(422);
    expect(unmapped.body.error.fields).toEqual({ 'mapping.name': 'required' });
    job.mapping = { name: 'Marke', country: 'Land' };
    const result = await apply(job);
    expect(result.counts).toMatchObject({ created: 1, failed: 1 });
    expect(result.rowErrors[0]).toMatchObject({ row: 3, code: 'duplicate_in_file' });
    expect(await collection('brands').findOne({ name })).toMatchObject({ country: 'Austria' });
  });

  it('updates prices, stock and part numbers of existing products only', async () => {
    const before = await collection('products').findOne({ sku: 'AER-210' });
    const missing = `NONE-${unique()}`;
    const files = {
      prices: `sku,price,sale_price\nAER-210,50,45\n${missing},1,\n`,
      inventory: `sku,stock\nAER-210,17\n${missing},1\n`,
      oem: `sku,oem_numbers\nAER-210,NEW 1; NEW 2\n${missing},A\n`,
    };
    for (const [dataset, content] of Object.entries(files)) {
      const { counts, rowErrors } = await apply(await start(dataset, content), 'update');
      expect(counts).toMatchObject({ created: 0, updated: 1, failed: 1 });
      expect(rowErrors[0]).toMatchObject({ row: 3, code: 'not_found' });
    }
    const after = await collection('products').findOne({ sku: 'AER-210' });
    expect(after).toMatchObject({ priceTetri: 5000, salePriceTetri: 4500, stock: 17, trackStock: true });
    expect(after.oemNumbers).toEqual([...before.oemNumbers, 'NEW 1', 'NEW 2']);
    expect(after.search.codes).toContain('new1');
    expect(after.name).toEqual(before.name);
  });

  it('imports vehicles, their specifications and the evidence for a product', async () => {
    const make = `Make ${unique()}`;
    const path = `${make},Model,G1`;
    const vehicles = `make,model,generation,year_from,engine,fuel\n${path},2015,2.0,petrol\n${path},2015,2.2,diesel\n`;
    expect((await apply(await start('vehicles', vehicles))).counts).toMatchObject({ created: 2, failed: 0 });

    const specifications = (value) =>
      `make,model,generation,engine,type,value_en,source\n${path},2.0,oil_capacity,${value},Manual p. 4\n${path},2.0,oem_part,Filter A1,Catalog\n${path},2.0,oem_part,Filter B2,Catalog\n${path},9.9,oil_capacity,1 L,x\n`;
    const first = await apply(await start('specifications', specifications('5.0 L')));
    expect(first.counts).toMatchObject({ created: 3, failed: 1 });
    expect(first.rowErrors[0]).toMatchObject({ row: 5, column: 'engine', code: 'not_found' });
    const second = await apply(await start('specifications', specifications('5.2 L')));
    expect(second.counts).toMatchObject({ created: 0, updated: 3 });

    const evidence = `sku,make,model,generation,engine,status,source_type,source_reference,verified_at\nFLT-409,${path},2.0,verified,oem_specification,Bulletin 7,2026-02-01\nFLT-409,${path},2.2,verified,oem_specification,,\n`;
    const result = await apply(await start('compatibility', evidence));
    expect(result.counts).toMatchObject({ created: 1, failed: 1 });
    expect(result.rowErrors.map(({ code }) => code)).toContain('source_required');
  });

  it('changes single lines of a specification table', async () => {
    const { _id, specifications: previous = [] } = await collection('products').findOne({ sku: 'BRK-540' });
    const label = `Thread ${unique()}`;
    const file = (value) =>
      `sku,label_en,label_ru,value_en\nBRK-540,${label},Резьба,${value}\nBRK-540,Weight ${label},Вес,9 kg\n`;
    await apply(await start('product_specifications', file('M12')), 'update');
    await apply(await start('product_specifications', file('M14')), 'update');
    const { specifications, search } = await collection('products').findOne({ _id });
    expect(specifications).toHaveLength(previous.length + 2);
    expect(specifications.find((line) => line.label.en === label).value.en).toBe('M14');
    expect(search.tokens).toContain('m14');
  });
});

describe('exports and templates', () => {
  beforeAll(async () => {
    await admin.put('/admin/translations/nav.offers', { value: { ka: '=1+1', en: 'Deals' } }).expect(204);
  });

  it.each(DATASETS.flatMap((dataset) => ['csv', 'xlsx'].map((format) => [dataset, format])))(
    'reads its own %s export as %s without a difference',
    async (dataset, format) => {
      const file = await download(`/admin/imports/export/${dataset}?format=${format}`);
      const job = await start(dataset, file, `${dataset}.${format}`);
      expect(Object.keys(job.mapping).sort()).toEqual([...job.columns].sort());
      const { counts, rowErrors } = await check(job, 'update');
      expect(rowErrors).toEqual([]);
      expect(counts).toMatchObject({ created: 0, updated: job.total, failed: 0 });
    },
  );

  it.each(DATASETS)('offers a template for %s', async (dataset) => {
    const { columns } = (await admin.get('/admin/meta')).body.data.datasets[dataset];
    const csv = (await download(`/admin/imports/template/${dataset}?format=csv`)).toString();
    expect(csv.trim().replace('\uFEFF', '').split(',')).toEqual(columns);
    const xlsx = await download(`/admin/imports/template/${dataset}?format=xlsx`);
    const { body } = await send(admin, dataset, xlsx, 'template.xlsx').expect(422);
    expect(body.error.code).toBe('empty_file');
  });

  it('refuses files that are not tables and data outside the role', async () => {
    const manager = await staffClient('catalog_manager');
    expect((await send(manager, 'products', Buffer.from([0, 1, 2]), 'data.exe')).status).toBe(415);
    expect((await send(manager, 'translations', 'key,ka\n')).status).toBe(403);
    await manager.get('/admin/imports/export/translations').expect(403);
  });
});
