import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import content from '../src/preview/public-content.json';
import { createPreviewTransport } from '../src/preview/transport.js';
const send = createPreviewTransport(content);

describe('standalone frontend preview', () => {
  it.each(['ka', 'en', 'ru'])('loads the real shell and home content in %s without an API', async (lang) => {
    const response = await send(`/bootstrap?lang=${lang}`);
    expect(response.body.data.settings.activeLanguages).toContain(lang);
    expect((await send('/pages/home')).body.data.sections[0].type).toBe('hero');
  });
  it('opens every exported product detail and paginates the catalog', async () => {
    for (const product of content.products) {
      expect((await send(`/products/${product.slug.en}`)).body.data._id).toBe(product._id);
    }
    const first = (await send('/products?limit=2')).body;
    const second = (await send('/products?limit=2&page=2')).body;
    expect(first.data).toHaveLength(2);
    expect(first.meta.total).toBe(content.products.length);
    expect(first.data.map((row) => row._id)).not.toEqual(second.data.map((row) => row._id));
  });
  it('filters and sorts the public catalog', async () => {
    const product = content.products[0];
    const response = await send(`/products?brand=${product.brand.slug}&sort=price_asc`);
    expect(response.body.data.length).toBeGreaterThan(0);
    expect(response.body.data.every((row) => row.brand.slug === product.brand.slug)).toBe(true);
    const prices = response.body.data.map((row) => row.effectivePriceTetri ?? row.salePriceTetri ?? row.priceTetri ?? 0);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
  });
  it('keeps sessions anonymous and never pretends to save a form', async () => {
    expect((await send('/auth/me')).body.data).toBeNull();
    for (const route of ['/auth/login', '/auth/register', '/bookings', '/inquiries']) {
      expect(await send(route, { method: 'POST', body: { email: 'test@example.com' } }))
        .toMatchObject({ status: 503, body: { error: { code: 'preview_read_only' } } });
    }
  });
  it('ships every local image referenced by the public snapshot', () => {
    const visit = (value) => {
      if (typeof value === 'string' && value.startsWith('/preview-media/')) expect(existsSync(`public${value}`), value).toBe(true);
      else if (value && typeof value === 'object') Object.values(value).forEach(visit);
    };
    visit(content);
  });
});
