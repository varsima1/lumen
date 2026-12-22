import { Router } from 'express';
import multer from 'multer';
import { AppError, notFound } from '@lumen/server-core/common/errors';
import { isObjectId } from '@lumen/server-core/common/validators';
import { createResourceRouter } from '../../common/resourceRouter.js';
import { defineResource, labelOf } from '../../common/resource.js';
import { publishing } from '../../common/publish.js';
import { env } from '../../config/env.js';
import { recordAudit } from '../audit/audit.model.js';
import { requirePermission } from '../auth/auth.middleware.js';
import { Brand } from '@lumen/server-core/modules/brands/brand.model';
import { Category } from '@lumen/server-core/modules/categories/category.model';
import { Banner, Offer, Page, Post } from '@lumen/server-core/modules/content/content.models';
import { Product } from '@lumen/server-core/modules/products/product.model';
import { Service } from '@lumen/server-core/modules/services/service.model';
import { Setting } from '@lumen/server-core/modules/settings/setting.model';
import { Media } from '@lumen/server-core/modules/media/media.model';
import { createMedia, removeFiles, replaceMedia } from './media.service.js';

/** Archived records count as well: they need their pictures when they are restored. */
const usedBy = (model, name, ...paths) => paths.map((path) => ({ model, path, name, archived: true }));

/** Section data is schemaless, so ids are stored there as strings. */
const usedInSections = (ids) => {
  const image = { $in: ids.map(String) };
  return { $or: [{ 'sections.data.image': image }, { 'draftSections.data.image': image }] };
};

export const mediaResource = defineResource({
  name: 'media',
  model: Media,
  permission: 'media',
  noCreate: true,
  search: ['filename', 'alt.ka', 'alt.en', 'alt.ru', 'folder'],
  filters: ['kind', 'folder'],
  readOnly: ['kind', 'key', 'url', 'mimeType', 'size', 'width', 'height', 'variants'],
  label: (doc) => doc.filename,
  references: [
    ...usedBy(Product, 'products', 'images', 'documents.media'),
    ...usedBy(Category, 'categories', 'image'),
    ...usedBy(Brand, 'brands', 'logo'),
    ...usedBy(Service, 'services', 'image'),
    ...usedBy(Post, 'posts', 'image'),
    ...usedBy(Offer, 'offers', 'image'),
    ...usedBy(Banner, 'banners', 'image'),
    ...usedBy(Setting, 'settings', 'logo', 'logoDark', 'favicon', 'seo.shareImage'),
    { model: Page, name: 'pages', match: usedInSections, archived: true },
  ],
  afterDelete: removeFiles,
});

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.MAX_UPLOAD_SIZE_MB * 1024 * 1024, files: 20, fields: 5 },
});
const write = requirePermission('media:write');

/** Every record that shows the file, including archived ones that could be restored. */
async function usageOf(id) {
  const found = await Promise.all(
    mediaResource.references.map(async ({ model, path, match, name }) => {
      const docs = await model
        .find(match ? match([id]) : { [path]: id })
        .select('name title key')
        .limit(100)
        .lean();
      return docs.map((doc) => ({ resource: name, id: String(doc._id), title: labelOf(doc) }));
    }),
  );
  return [...new Map(found.flat().map((item) => [`${item.resource}/${item.id}`, item])).values()];
}

export const mediaRouter = Router();

mediaRouter.get('/:id/usage', requirePermission('media:read'), async (req, res) => {
  if (!isObjectId(req.params.id)) throw notFound();
  res.json({ data: await usageOf(req.params.id) });
});

mediaRouter.post('/upload', write, upload.array('files', 20), async (req, res) => {
  if (!req.files?.length) throw new AppError(422, 'validation_failed', { fields: { files: 'required' } });
  const created = [];
  const failed = [];
  for (const file of req.files) {
    try {
      created.push(await createMedia(file, { folder: String(req.body.folder ?? '').slice(0, 60) }));
    } catch (error) {
      if (!(error instanceof AppError)) throw error;
      failed.push({ filename: file.originalname, code: error.code });
    }
  }
  if (!created.length) throw new AppError(422, failed[0].code);
  await Promise.all(
    created.map((doc) =>
      recordAudit(req.user, { action: 'create', resource: 'media', targetId: doc.id, label: doc.filename }),
    ),
  );
  res.status(201).json({ data: created, failed });
});

mediaRouter.post('/:id/replace', write, upload.single('file'), async (req, res) => {
  const doc = isObjectId(req.params.id) ? await Media.findById(req.params.id) : null;
  if (!doc || !req.file) throw notFound();
  const updated = await publishing(() => replaceMedia(doc, req.file));
  await recordAudit(req.user, {
    action: 'update',
    resource: 'media',
    targetId: updated.id,
    label: updated.filename,
    changes: ['file'],
  });
  res.json({ data: updated });
});

mediaRouter.use(createResourceRouter(mediaResource));
