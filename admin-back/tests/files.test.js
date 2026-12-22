import sharp from 'sharp';
import { beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { api, app, collection, staffClient, text, unique, useDatabase } from './helpers.js';

useDatabase();
let admin;
beforeAll(async () => {
  admin = await staffClient('catalog_manager');
});

describe('media library', () => {
  const upload = (buffer, name) =>
    admin.agent
      .post(api('/admin/media/upload'))
      .set('x-csrf-token', admin.session.csrfToken)
      .attach('files', buffer, name);
  const picture = () =>
    sharp({ create: { width: 900, height: 600, channels: 3, background: '#d7141f' } })
      .png()
      .toBuffer();

  it('re-encodes images and creates responsive sizes', async () => {
    const { body } = await upload(await picture(), 'ფოტო.png').expect(201);
    const [media] = body.data;
    expect(media).toMatchObject({ kind: 'image', mimeType: 'image/webp', width: 900, height: 600 });
    expect(media.variants.map(({ width }) => width)).toEqual([320, 640]);
    await request(app).get(media.url).expect(200).expect('content-type', /webp/);
  });

  it.each([
    ['page.png', '<html><script>alert(1)</script></html>'],
    ['drawing.svg', '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'],
    ['program.jpg', Buffer.from('4d5a90000300000004000000ffff0000', 'hex')],
  ])('refuses %s whatever its name says', async (name, content) => {
    const { body } = await upload(Buffer.from(content), name).expect(422);
    expect(body.error.code).toBe('unsupported_file_type');
  });

  it('refuses a PDF with a script', async () => {
    const { body } = await upload(
      Buffer.from('%PDF-1.7\n1 0 obj << /S /JavaScript /JS (app.alert(1)) >> endobj\n%%EOF'),
      'sheet.pdf',
    ).expect(422);
    expect(body.error.code).toBe('unsafe_document');
  });

  it('protects images that are in use and lists where', async () => {
    const { _id, images } = await collection('products').findOne({ 'images.0': { $exists: true } });
    const { body } = await admin.delete(`/admin/media/${images[0]}?permanent=true`).expect(409);
    expect(body.error.code).toBe('record_in_use');
    const usage = (await admin.get(`/admin/media/${images[0]}/usage`).expect(200)).body.data;
    expect(usage).toContainEqual(expect.objectContaining({ resource: 'products', id: String(_id) }));
  });

  it('keeps a picture that only an archived record uses', async () => {
    const [media] = (await upload(await picture(), 'archived.png').expect(201)).body.data;
    const category = (
      await admin
        .post('/admin/categories', { name: text(`არქივი ${unique()}`), image: media._id })
        .expect(201)
    ).body.data;
    await admin.delete(`/admin/categories/${category._id}`).expect(204);
    const { body } = await admin.delete(`/admin/media/${media._id}?permanent=true`).expect(409);
    expect(body.error.details.usages).toEqual([{ name: 'categories', count: 1 }]);
    await admin.delete(`/admin/categories/${category._id}?permanent=true`).expect(204);
    await admin.delete(`/admin/media/${media._id}?permanent=true`).expect(204);
    await request(app).get(media.url).expect(404);
  });

  it('replaces a file and keeps its record', async () => {
    const [media] = (await upload(await picture(), 'before.png').expect(201)).body.data;
    const { body } = await admin.agent
      .post(api(`/admin/media/${media._id}/replace`))
      .set('x-csrf-token', admin.session.csrfToken)
      .attach('file', await picture(), 'after.png')
      .expect(200);
    expect(body.data._id).toBe(media._id);
    expect(body.data.url).not.toBe(media.url);
    await request(app).get(body.data.url).expect(200);
  });
});
