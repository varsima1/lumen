import { isDeepStrictEqual } from 'node:util';
import { invalid } from '@lumen/server-core/common/errors';
import { LANGUAGES } from '@lumen/server-core/common/localized';
import { defineResource } from '../../common/resource.js';
import { MEDIA_SELECT } from '@lumen/server-core/modules/media/media.model';
import { Product } from '@lumen/server-core/modules/products/product.model';
import { reindexProducts } from '../search/indexer.js';
import { redirectSlugChange } from '../seo/redirects.js';
import { Category } from '@lumen/server-core/modules/categories/category.model';

async function resolveAncestors(doc, parentId) {
  if (!parentId) return [];
  const parent = await Category.findOne({ _id: parentId, deletedAt: null }).lean();
  if (!parent) throw invalid({ parent: 'invalid' });
  if (parent._id.equals(doc._id) || parent.ancestors.some((id) => id.equals(doc._id)))
    throw invalid({ parent: 'circular_parent' });
  return [...parent.ancestors, parent._id];
}

/** Rebuilds the ancestor path of every descendant after a category moved. */
async function updateDescendants(doc) {
  const descendants = await Category.find({ ancestors: doc._id }).select('ancestors').lean();
  for (const { _id, ancestors } of descendants) {
    const position = ancestors.findIndex((id) => id.equals(doc._id));
    await Category.updateOne({ _id }, { ancestors: [...doc.ancestors, ...ancestors.slice(position)] });
  }
}

export const categoryResource = defineResource({
  name: 'categories',
  model: Category,
  permission: 'catalog',
  search: LANGUAGES.map((lang) => `name.${lang}`),
  filters: ['status', 'featured', 'parent'],
  bulkFields: ['status', 'featured'],
  readOnly: ['ancestors'],
  sort: { order: 1, _id: 1 },
  populate: [
    { path: 'image', select: MEDIA_SELECT },
    { path: 'parent', select: 'name' },
  ],
  references: [
    { model: Product, path: 'category', name: 'products' },
    { model: Category, path: 'parent', name: 'categories' },
  ],
  requires: [{ model: Category, path: 'parent' }],
  async prepare(data, { doc }) {
    const keys = (data.attributes ?? []).map(({ key }) => key);
    if (new Set(keys).size !== keys.length) throw invalid({ attributes: 'duplicate_keys' });
    if (!('parent' in data)) return data;
    const parent = data.parent || null;
    return { ...data, parent, ancestors: await resolveAncestors(doc, parent) };
  },
  async afterSave(doc, { previous }) {
    if (!previous) return;
    await redirectSlugChange('categories', previous, doc);
    const moved = String(previous.parent) !== String(doc.parent);
    const renamed = LANGUAGES.some((lang) => previous.name?.[lang] !== doc.name?.[lang]);
    // Products are also found by the translated labels of their attribute values.
    const relabelled = !isDeepStrictEqual(previous.attributes, doc.toObject().attributes);
    if (moved) await updateDescendants(doc);
    if (moved || renamed || relabelled) {
      const affected = await Category.find({ $or: [{ _id: doc._id }, { ancestors: doc._id }] }).distinct(
        '_id',
      );
      await reindexProducts({ category: { $in: affected } });
    }
  },
});
