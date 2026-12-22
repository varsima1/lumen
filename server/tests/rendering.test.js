import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { assertRestricted } from '../src/config/databaseChecks.js';
import { normalizePageUrl } from '../src/modules/rendering/pageUrl.js';
import { app, changeRecord, collection, useDatabase } from './helpers.js';

useDatabase();
let server;
let origin;
// The renderer calls the API of the same process, so the application has to listen.
beforeAll(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  origin = `http://127.0.0.1:${server.address().port}`;
});
afterAll(() => server.close());

const open = async (path) => {
  const response = await fetch(`${origin}${path}`, { redirect: 'manual' });
  const html = await response.text();
  const field = (id) => new RegExp(`id="${id}">([^<]*)<`).exec(html)?.[1];
  return { response, html, url: field('url'), renders: Number(field('renders')) };
};

describe('page addresses', () => {
  it.each([
    ['/en/products?utm_source=x&page=2', '/en/products?page=2'],
    ['/en/products?sort=newest&brand=a', '/en/products?brand=a&sort=newest'],
    ['/en/products?attr.viscosity=5W-30&attr.$x=1', '/en/products?attr.viscosity=5W-30'],
    ['/en?q=&random=1', '/en'],
  ])('reduces %s', (from, to) => expect(normalizePageUrl(from)).toBe(to));
});

describe('rendered pages', () => {
  it('allows the scripts of the template and no others', async () => {
    const { response, html } = await open('/en?a=1');
    const [, nonce] = /script-src[^;]*'nonce-([^']+)'/.exec(response.headers.get('content-security-policy'));
    const scripts = html.match(/<script[^>]*>/g);
    expect(scripts.filter((tag) => tag.includes(`nonce="${nonce}"`))).toHaveLength(2);
    expect(scripts).toContain('<script>');
    expect(html).toContain('"text":"\\u003c/script>"');
    expect(html).toContain('modulepreload');
  });

  it('renders invented parameters once', async () => {
    const first = await open('/en/brands?cache=1');
    const second = await open('/en/brands?cache=2');
    expect(second.url).toBe('/en/brands');
    expect(second.renders).toBe(first.renders);
  });

  it.each(['preview', 'token'])('neither renders, caches nor indexes a page with a %s', async (name) => {
    const { response, html } = await open(`/en/about?${name}=secret-value`);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(response.headers.get('x-robots-tag')).toContain('noindex');
    expect(html).not.toContain('id="renders"');
    expect(html).not.toContain('secret-value');
  });

  it('opens the default language and follows stored redirects', async () => {
    expect((await open('/')).response.headers.get('location')).toBe('/ka');
    await collection('redirects').insertOne({ from: '/en/old', to: '/en/new', permanent: true });
    const { response } = await open('/en/old?page=2');
    expect([response.status, response.headers.get('location')]).toEqual([301, '/en/new?page=2']);
  });

  it('counts a product page although it came from the cache', async () => {
    const { _id, slug } = await collection('products').findOne({ sku: 'OIL-5W30' });
    await open(`/en/products/${slug.en}`);
    const metric = () => collection('metrics').findOne({ metric: 'product_view', subject: String(_id) });
    await expect.poll(async () => (await metric())?.count).toBe(1);
  });

  it('applies the theme of the settings', async () => {
    await changeRecord('settings', { _id: 'site' }, { defaultTheme: 'dark' });
    expect((await open('/en')).html).toContain('data-default-theme="dark"');
    await changeRecord('settings', { _id: 'site' }, { defaultTheme: 'system' });
  });
});

describe('database user', () => {
  it('must not have administrative roles', () => {
    expect(() => assertRestricted(['lumenPublic'])).not.toThrow();
    for (const role of ['root', 'readWrite', 'readWriteAnyDatabase', 'dbOwner', 'lumenAdmin'])
      expect(() => assertRestricted([role])).toThrow(/restricted user/);
  });
});
