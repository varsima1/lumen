import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { api, app, changeRecord, collection, get, post, useDatabase } from './helpers.js';

useDatabase();
const skus = ({ body }) => body.data.map(({ sku }) => sku);

describe('catalog', () => {
  it('lists products with paging and never exposes search internals', async () => {
    const { body } = await get('/products?limit=5&sort=price_asc').expect(200);
    expect(body.data).toHaveLength(5);
    expect(body.meta).toMatchObject({ page: 1, limit: 5, pages: Math.ceil(body.meta.total / 5) });
    expect(body.meta.total).toBeGreaterThanOrEqual(21);
    const prices = body.data.map((item) => item.salePriceTetri ?? item.priceTetri);
    expect(prices).toEqual(prices.toSorted((a, b) => a - b));
    expect(body.data[0]).not.toHaveProperty('search');
  });

  it('filters by a category characteristic and includes subcategories', async () => {
    const response = await get('/products?category=oils-fluids&attr.viscosity=5W-30').expect(200);
    expect(skus(response)).toEqual(['OIL-5W30']);
  });

  it('returns filters that belong to the category', async () => {
    const { body } = await get('/products/facets?category=engine-oils').expect(200);
    expect(body.data.attributes.map(({ key }) => key)).toContain('viscosity');
    const brakes = await get('/products/facets?category=brake-pads').expect(200);
    expect(brakes.body.data.attributes.map(({ key }) => key)).not.toContain('viscosity');
  });

  it('counts the values of a filter without its own selection', async () => {
    const facets = async (query) => (await get(`/products/facets?${query}`).expect(200)).body.data;
    const all = await facets('category=engine-oils');
    const [first] = all.brands;
    const selected = await facets(`category=engine-oils&brand=${first.slug}`);
    expect(selected.brands).toEqual(all.brands);
    const count = (list) => list.reduce((sum, item) => sum + item.count, 0);
    expect(count(selected.categories)).toBe(first.count);

    const viscosity = ({ attributes }) => attributes.find(({ key }) => key === 'viscosity').values;
    const [{ value }] = viscosity(all);
    const narrowed = await facets(`category=engine-oils&attr.viscosity=${value}`);
    expect(viscosity(narrowed)).toEqual(viscosity(all));
    expect(count(narrowed.brands)).toBeLessThan(count(all.brands));
  });

  it('counts package sizes of variants like the filter does', async () => {
    const { packages } = (await get('/products/facets').expect(200)).body.data;
    expect(packages.map(({ _id }) => _id)).toContain('5L');
    for (const { _id, count } of packages)
      expect((await get(`/products?package=${encodeURIComponent(_id)}`)).body.meta.total).toBe(count);
  });

  it('ignores a sort order that is not offered', async () => {
    for (const sort of ['constructor', '__proto__', 'stock', '$where'])
      await get(`/products?sort=${sort}`).expect(200);
  });

  it('shows no price anywhere once prices are switched off', async () => {
    await changeRecord('settings', { _id: 'site' }, { showPrices: false });
    const product = (await get('/products?q=FLT-409')).body.data[0];
    const facets = (await get('/products/facets')).body.data;
    const inquiry = await post('/inquiries', {
      name: 'Nino',
      phone: '+995 555 12 34 56',
      items: [{ product: product._id, quantity: 1 }],
    }).expect(201);
    await changeRecord('settings', { _id: 'site' }, { showPrices: true });
    for (const field of ['priceTetri', 'salePriceTetri', 'effectivePriceTetri', 'discounted'])
      expect(product).not.toHaveProperty(field);
    expect(facets.price).toBeNull();
    expect(inquiry.body.data).toEqual({ number: expect.any(String) });
  });

  it('answers a missing product with 404 and a stable code', async () => {
    const { body } = await get('/products/missing-product').expect(404);
    expect(body).toEqual({ error: { code: 'product_not_found' } });
  });
});

describe('search', () => {
  it.each([
    ['5W30', 'OIL-5W30'],
    ['OIL-5W30', 'OIL-5W30'],
    ['SAMPLE-LL04-5W30', 'OIL-5W30'],
    ['ზეთის ფილტრი', 'FLT-409'],
    ['масляный фильтр', 'FLT-409'],
    ['oil filtr', 'FLT-409'],
  ])('finds %s', async (query, sku) => {
    expect(skus(await get(`/search?q=${encodeURIComponent(query)}`).expect(200))).toContain(sku);
  });

  it.each([
    ['a part number inside a sentence', 'oil filter FLT-409', 'FLT-409'],
    ['a translated characteristic', 'синтетическое 5W-30', 'OIL-5W30'],
  ])('finds %s', async (_, query, sku) => {
    expect(skus(await get(`/search?q=${encodeURIComponent(query)}`).expect(200))).toContain(sku);
  });

  it('finds an approval and a synonym', async () => {
    const { approvals } = await collection('products').findOne({ 'approvals.0': { $exists: true } });
    const [{ standard }] = approvals;
    const { body } = await get(`/search?q=${encodeURIComponent(standard)}`).expect(200);
    expect(body.data[0].approvals.map((approval) => approval.standard)).toContain(standard);
    expect(skus(await get(`/search?q=${encodeURIComponent('тосол')}`))).toContain('CLT-G12');
  });

  it('ranks an exact number before products that only begin with it', async () => {
    const codesOf = async (sku) => (await collection('products').findOne({ sku })).search.codes;
    const before = { 'AER-C88': await codesOf('AER-C88'), 'FLT-409': await codesOf('FLT-409') };
    await changeRecord('products', { sku: 'AER-C88' }, { 'search.codes': [...before['AER-C88'], 'twin77'] });
    await changeRecord('products', { sku: 'FLT-409' }, { 'search.codes': [...before['FLT-409'], 'twin771'] });
    for (const query of ['TWIN-77', 'twin 77', 'filter TWIN-77'])
      expect(skus(await get(`/search?q=${encodeURIComponent(query)}`))[0]).toBe('AER-C88');
    expect(skus(await get('/search?q=TWIN-77'))).toContain('FLT-409');
    for (const [sku, codes] of Object.entries(before))
      await changeRecord('products', { sku }, { 'search.codes': codes });
  });

  it('offers a corrected spelling', async () => {
    const { body } = await get('/search?q=antifreze').expect(200);
    expect(body.correctedQuery).toBe('antifreeze');
    expect(skus({ body })).toContain('CLT-G12');
    expect((await get('/search?q=antifreeze')).body.correctedQuery).toBeUndefined();
  });

  it('sorts search results by price when asked to', async () => {
    const { body } = await get('/search?q=oil&sort=price_asc').expect(200);
    const prices = body.data.map(({ effectivePriceTetri }) => effectivePriceTetri).filter(Boolean);
    expect(prices.length).toBeGreaterThan(1);
    expect(prices).toEqual(prices.toSorted((a, b) => a - b));
  });

  it('treats special characters as text', async () => {
    await get(`/search?q=${encodeURIComponent('.*($[')}`).expect(200);
  });

  it('suggests products and categories with what a preview needs', async () => {
    const { products, categories, completions } = (await get('/search/suggestions?q=brake').expect(200)).body
      .data;
    expect(products[0].images[0].url).toBeTruthy();
    expect(products[0]).toHaveProperty('priceTetri');
    expect(products[0]).toHaveProperty('availability');
    expect(categories[0]).toHaveProperty('image');
    expect(completions).toBeInstanceOf(Array);
  });
});

describe('vehicle search', () => {
  const find = async (q) => (await get(`/vehicles/search?q=${encodeURIComponent(q)}`).expect(200)).body.data;
  const names = (list) =>
    list.map(({ make, model, engine }) => [make.name, model.name, engine?.name].join(' '));

  it.each([
    ['BMW 330i 2020', 'BMW 3 Series 330i', 2020],
    ['toyota camry 2.5', 'Toyota Camry 2.5', null],
    ['G20 330i', 'BMW 3 Series 330i', null],
    ['ბმვ g20 320d', 'BMW 3 Series 320d', null],
  ])('understands %s', async (query, expected, year) => {
    const [best] = await find(query);
    expect(names([best])).toEqual([expected]);
    expect(best.year).toBe(year);
    expect(best.generation).toHaveProperty('isSample', true);
  });

  it('never invents a variant', async () => {
    expect(await find('BMW 330i 1995')).toEqual([]);
    expect(await find('BMW X99')).toEqual([]);
    expect(await find('2020')).toEqual([]);
    expect(await find('')).toEqual([]);
  });
});

describe('visits', () => {
  const total = async (metric, subject) =>
    (await collection('metrics').findOne({ metric, subject: String(subject) }))?.count ?? 0;

  it('counts a repeated view once and never writes to the product', async () => {
    const product = await collection('products').findOne({ sku: 'BRK-882' });
    for (let visit = 0; visit < 3; visit += 1) await get(`/products/${product.slug.en}`).expect(200);
    await expect.poll(() => total('product_view', product._id)).toBe(1);
    expect((await collection('products').findOne({ _id: product._id })).popularity).toBe(product.popularity);
  });

  it('does not count subjects that do not exist', async () => {
    const subject = 'a'.repeat(24);
    await post('/events', { metric: 'vehicle_selected', subject }).expect(204);
    expect(await total('vehicle_selected', subject)).toBe(0);
    await post('/events', { metric: 'product_view', subject }).expect(422);
  });
});

describe('request safety', () => {
  it.each([{ email: { $gt: '' } }, { 'items.0.product': 'x' }])('rejects the keys of %j', async (body) => {
    const response = await post('/inquiries', body).expect(400);
    expect(response.body.error.code).toBe('malformed_request');
  });

  it('rejects invalid JSON without a stack trace', async () => {
    const response = await request(app)
      .post(api('/inquiries'))
      .set('content-type', 'application/json')
      .send('{"broken"')
      .expect(400);
    expect(response.text).not.toMatch(/at |node_modules|SyntaxError/);
  });

  it('rejects changes from another website', async () => {
    const { body } = await request(app)
      .post(api('/inquiries'))
      .set('origin', 'https://evil.example')
      .send({})
      .expect(403);
    expect(body.error.code).toBe('origin_not_allowed');
  });

  it('sends security headers and hides the technology', async () => {
    const { headers } = await get('/health').expect(200);
    expect(headers['content-security-policy']).toContain("object-src 'none'");
    expect(headers['x-content-type-options']).toBe('nosniff');
    expect(headers).not.toHaveProperty('x-powered-by');
  });
});

describe('search engine files', () => {
  it('serves robots.txt and a sitemap with language alternates', async () => {
    expect((await request(app).get('/robots.txt').expect(200)).text).toContain('Sitemap:');
    expect((await request(app).get('/sitemap.xml').expect(200)).text).toContain('products-1.xml');
    const products = (await request(app).get('/sitemaps/products-1.xml').expect(200)).text;
    for (const file of ['products-0.xml', 'products--1.xml', 'constructor-1.xml'])
      await request(app).get(`/sitemaps/${file}`).expect(404);
    for (const lang of ['ka', 'en', 'ru', 'x-default']) expect(products).toContain(`hreflang="${lang}"`);
  });
});
