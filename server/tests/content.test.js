import { randomBytes } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { sha256 } from '@lumen/server-core/modules/accounts/accounts';
import { collection, get, useDatabase } from './helpers.js';

useDatabase();

describe('page previews', () => {
  const store = async (expiresAt) => {
    const token = randomBytes(32).toString('base64url');
    const page = { key: 'about', title: { en: 'Draft title' }, slug: { en: 'about' }, sections: [] };
    await collection('page_previews').insertOne({ tokenHash: sha256(token), page, expiresAt });
    return token;
  };

  it('shows the snapshot to holders of the token only and forbids storing it', async () => {
    const token = await store(new Date(Date.now() + 60_000));
    const { body, headers } = await get(`/pages/about?preview=${token}`).expect(200);
    expect(body.data.title.en).toBe('Draft title');
    expect(headers['cache-control']).toBe('no-store');
    expect(headers['x-robots-tag']).toContain('noindex');
    expect((await get('/pages/about')).body.data.title.en).not.toBe('Draft title');
    await get(`/pages/contact?preview=${token}`).expect(404);
    await get('/pages/about?preview=true').expect(404);
  });

  it('refuses an expired token even before the database removed it', async () => {
    const token = await store(new Date(Date.now() - 1000));
    await get(`/pages/about?preview=${token}`).expect(404);
  });
});

describe('content', () => {
  it('sends the settings, menus and texts a page needs', async () => {
    const { settings, menus, categories } = (await get('/bootstrap?lang=en').expect(200)).body.data;
    expect(settings.design).toEqual({ radius: 'sharp', headings: 'display', heroHeight: 'standard' });
    expect(settings).not.toHaveProperty('notificationEmail');
    expect(menus).toBeTruthy();
    expect(categories.length).toBeGreaterThan(10);
  });

  it('delivers images as public media records', async () => {
    const [post] = (await get('/posts')).body.data;
    expect(post.image.url).toMatch(/^\/uploads\//);
    expect(post.image).not.toHaveProperty('key');
    expect(post.image.variants[0]).not.toHaveProperty('key');
  });

  it('hides internal fields of a category', async () => {
    const { data } = (await get('/categories/engine-oils').expect(200)).body;
    expect(data.attributes.map(({ key }) => key)).toContain('viscosity');
    for (const field of ['__v', 'status', 'deletedAt']) expect(data).not.toHaveProperty(field);
  });
});
