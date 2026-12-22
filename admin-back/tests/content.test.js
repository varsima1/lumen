import { beforeAll, describe, expect, it } from 'vitest';
import { collection, staffClient, text, unique, useDatabase } from './helpers.js';
import { usePublicServer } from './publicServer.js';

useDatabase();
const site = usePublicServer();
let admin;
beforeAll(async () => {
  admin = await staffClient();
});

describe('page builder', () => {
  it('keeps a draft private until it is published', async () => {
    const title = text(`გვერდი ${unique()}`);
    const page = (await admin.post('/admin/pages', { title, status: 'published' }).expect(201)).body.data;
    const draftSections = [
      { id: 'one', type: 'richText', visible: true, data: { body: text('ახალი ტექსტი'), script: 'ignored' } },
    ];
    await admin.patch(`/admin/pages/${page._id}`, { draftSections }).expect(200);
    const path = `/pages/${page.slug.en}`;
    await site.eventually(path, ({ data }) => data?.sections).toEqual([]);

    const { url } = (await admin.post(`/admin/pages/${page._id}/preview`).expect(201)).body.data;
    expect(url).toMatch(/^http:\/\/localhost:5173\/ka\/pages\/.+\?preview=[\w-]{43}$/);
    const token = new URL(url).searchParams.get('preview');
    const preview = (await site.get(`${path}?preview=${token}`)).data.sections;
    expect(preview).toHaveLength(1);
    expect(preview[0].data).not.toHaveProperty('script');
    const stored = await collection('page_previews').find().toArray();
    expect(JSON.stringify(stored)).not.toContain(token);

    await admin.patch(`/admin/pages/${page._id}`, { publish: true }).expect(200);
    await site.eventually(path, ({ data }) => data.sections[0]?.data.body.en).toBe('ახალი ტექსტი en');
  });

  it('protects built-in pages', async () => {
    const home = (await admin.get('/admin/pages?limit=50')).body.data.find(({ key }) => key === 'home');
    await admin.delete(`/admin/pages/${home._id}`).expect(409);
  });
});

describe('settings, translations and banners', () => {
  it('updates settings and keeps the default language active', async () => {
    const before = (await admin.get('/admin/settings')).body.data.settings;
    const { body } = await admin
      .patch('/admin/settings', { activeLanguages: ['ka', 'en'], defaultLanguage: 'ru' })
      .expect(200);
    expect(body.data.settings.activeLanguages).toContain('ru');
    await admin.patch('/admin/settings', { defaultTheme: 'dark' }).expect(200);
    await site.eventually('/bootstrap?lang=ka', ({ data }) => data.settings.defaultTheme).toBe('dark');
    await admin
      .patch('/admin/settings', {
        defaultTheme: before.defaultTheme,
        defaultLanguage: before.defaultLanguage,
        activeLanguages: before.activeLanguages,
      })
      .expect(200);
  });

  it('accepts only readable brand colours', async () => {
    const colorsOf = ({ body }) => body.data.settings.colors;
    const before = colorsOf(await admin.get('/admin/settings'));
    const { body } = await admin
      .patch('/admin/settings', { colors: { primary: '#ff9900', primaryDark: '#5a0000' } })
      .expect(422);
    expect(body.error.fields).toEqual({
      'colors.primary': 'brand_contrast_low',
      'colors.primaryDark': 'brand_contrast_low',
    });
    await admin.patch('/admin/settings', { colors: { primary: 'red;}' } }).expect(422);
    const changed = await admin.patch('/admin/settings', { colors: { primary: '#0b5cad' } }).expect(200);
    expect(colorsOf(changed)).toEqual({ ...before, primary: '#0b5cad' });
    await admin.patch('/admin/settings', { colors: before }).expect(200);
  });

  it('offers a fixed choice of designs and never free styles', async () => {
    const design = { radius: 'soft', headings: 'text', heroHeight: 'compact' };
    await admin.patch('/admin/settings', { design: { ...design, css: 'body{}' } }).expect(200);
    await site.eventually('/settings/public', ({ data }) => data.design).toEqual(design);
    const { body } = await admin.patch('/admin/settings', { design: { radius: '9px' } }).expect(422);
    expect(body.error.fields).toEqual({ 'design.radius': 'invalid' });
    for (const value of [null, 'soft', []])
      await admin.patch('/admin/settings', { design: value }).expect(422);
    await admin
      .patch('/admin/settings', { design: { radius: 'sharp', headings: 'display', heroHeight: 'standard' } })
      .expect(200);
  });

  it('keeps options of a group that a change does not mention', async () => {
    const booking = async () => (await admin.get('/admin/settings')).body.data.settings.booking;
    const before = await booking();
    await admin.patch('/admin/settings', { booking: { leadTimeHours: 5 } }).expect(200);
    expect(await booking()).toEqual({ ...before, leadTimeHours: 5 });
    await admin.patch('/admin/settings', { booking: before }).expect(200);
  });

  it('overrides and restores an interface text', async () => {
    await admin.put('/admin/translations/nav.catalog', { value: { en: 'Shop' } }).expect(204);
    const texts = ({ data }) => JSON.stringify(data);
    await site.eventually('/translations/en', texts).toContain('Shop');
    await admin.put('/admin/translations/nav.catalog', { value: {} }).expect(204);
    await site.eventually('/translations/en', texts).not.toContain('Shop');
  });

  it('shows a banner only at its placement and inside its period', async () => {
    const base = { title: text('ბანერი'), status: 'published', placement: 'catalog' };
    await admin.post('/admin/banners', base).expect(201);
    await admin.post('/admin/banners', { ...base, endsAt: '2020-01-01' }).expect(201);
    await site.eventually('/banners?placement=catalog', ({ data }) => data.length).toBe(1);
    expect((await site.get('/banners?placement=home')).data).toHaveLength(0);
  });

  it('records changes in the audit log', async () => {
    const { body } = await admin.get('/admin/audit?resource=banners').expect(200);
    expect(body.data[0]).toMatchObject({ action: 'create', userName: 'super_admin' });
  });

  it('opens the dashboard and the reports', async () => {
    const { data } = (await admin.get('/admin/dashboard').expect(200)).body;
    expect(data.inquiriesByStatus).toHaveProperty('new');
    expect(data.lowStock).toBeInstanceOf(Array);
    expect(data.failedSearches).toBeInstanceOf(Array);
    await admin.get('/admin/analytics?days=30').expect(200);
    await admin.get('/admin/seo/report').expect(200);
  });
});

describe('photographs', () => {
  it('illustrate categories, services, articles, offers and the hero', async () => {
    const pictures = async (path) => {
      const { data } = await site.get(path);
      return Object.fromEntries(data.map(({ slug, title, image }) => [slug?.en ?? title.en, image]));
    };
    const categories = await pictures('/categories');
    expect(categories['oils-fluids'].filename).toBe('oil-pour.webp');
    expect(categories['oils-fluids'].alt.ka).toMatch(/[ა-ჰ]/);
    expect(categories['lubricants-greases']).toBeNull();
    const services = Object.values(await pictures('/services'));
    expect(services).toHaveLength(8);
    for (const image of services) expect(image.variants.map(({ width }) => width)).toContain(640);
    expect((await pictures('/posts'))['winter-checklist'].filename).toBe('winter-road.webp');
    expect((await pictures('/offers'))['Brake set'].filename).toBe('brake-drilled.webp');
    const [hero] = (await site.get('/pages/home')).data.sections;
    expect(hero.data.image.filename).toBe('hero-taillight.webp');
    expect(await collection('media').countDocuments({ folder: 'photography', isSample: false })).toBe(26);
  });
});

describe('global search', () => {
  it('finds records of all kinds', async () => {
    const find = async (client, q) => (await client.get(`/admin/search?q=${q}`).expect(200)).body.data;
    const [product] = await find(admin, 'FLT-409');
    expect(product).toMatchObject({ resource: 'products', subtitle: 'FLT-409' });
    expect(product.image.url).toBeTruthy();
    expect((await find(admin, 'BMW')).map(({ resource }) => resource)).toContain('vehicle-makes');
    expect(await find(admin, 'x')).toEqual([]);
    expect(await find(admin, '.*')).toEqual([]);
  });

  it('respects the permissions of the role', async () => {
    const editor = await staffClient('content_manager');
    const found = (await editor.get('/admin/search?q=INQ').expect(200)).body.data;
    expect(found.filter(({ resource }) => resource === 'inquiries')).toEqual([]);
  });
});
