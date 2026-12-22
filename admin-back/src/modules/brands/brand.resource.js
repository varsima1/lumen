import { defineResource } from '../../common/resource.js';
import { slugify } from '@lumen/server-core/common/text';
import { MEDIA_SELECT } from '@lumen/server-core/modules/media/media.model';
import { Product } from '@lumen/server-core/modules/products/product.model';
import { reindexProducts } from '../search/indexer.js';
import { redirectSlugChange } from '../seo/redirects.js';
import { Brand } from '@lumen/server-core/modules/brands/brand.model';

export const brandResource = defineResource({
  name: 'brands',
  model: Brand,
  permission: 'catalog',
  search: ['name', 'slug', 'country'],
  filters: ['status', 'featured'],
  bulkFields: ['status', 'featured'],
  sort: { order: 1, name: 1 },
  populate: [{ path: 'logo', select: MEDIA_SELECT }],
  references: [{ model: Product, path: 'brand', name: 'products' }],
  prepare: (data, { doc }) => ({ ...data, slug: slugify(data.slug || doc.slug || data.name) }),
  async afterSave(doc, { previous }) {
    await redirectSlugChange('brands', previous, doc);
    if (previous && previous.name !== doc.name) await reindexProducts({ brand: doc._id });
  },
});
