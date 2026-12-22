import { PUBLISH_STATUSES } from '@lumen/shared-contracts/enums';
import { compact } from '@lumen/server-core/common/objects';
import { bySlug, LIVE } from '@lumen/server-core/common/plugins';
import { slugify } from '@lumen/server-core/common/text';
import { Brand } from '@lumen/server-core/modules/brands/brand.model';
import { Category } from '@lumen/server-core/modules/categories/category.model';
import { brandResource } from '../../brands/brand.resource.js';
import { categoryResource } from '../../categories/category.resource.js';
import {
  enumCell,
  localizedCells,
  localizedColumns,
  localizedOut,
  numberCell,
  requireCell,
} from '../values.js';
import { categoryByRef } from './lookup.js';

export const brands = {
  area: 'catalog',
  resource: brandResource,
  required: ['name'],
  columns: ['name', 'slug', 'country', 'website', ...localizedColumns('description'), 'status'],
  key: (row) => row.name.toLowerCase(),
  find: (row) =>
    Brand.findOne({ $or: [{ slug: slugify(row.slug || row.name) }, { name: requireCell(row, 'name') }] }),
  build: (row, doc) =>
    compact({
      name: row.name,
      slug: row.slug || undefined,
      country: row.country || undefined,
      website: row.website || undefined,
      description: localizedCells(row, 'description', doc?.description),
      status: enumCell(row, 'status', PUBLISH_STATUSES),
    }),
  async *rows() {
    for await (const brand of Brand.find(LIVE).lean().cursor())
      yield {
        name: brand.name,
        slug: brand.slug,
        country: brand.country,
        website: brand.website,
        ...localizedOut('description', brand.description),
        status: brand.status,
      };
  },
};

export const categories = {
  area: 'catalog',
  resource: categoryResource,
  required: ['slug'],
  columns: [
    'slug',
    ...localizedColumns('name'),
    'parent',
    ...localizedColumns('description'),
    'icon',
    'order',
    'status',
  ],
  key: (row) => row.slug,
  find: (row) => Category.findOne(bySlug(requireCell(row, 'slug'))),
  build: async (row, doc) =>
    compact({
      name: localizedCells(row, 'name', doc?.name),
      slug: doc ? undefined : { ka: row.slug, en: row.slug, ru: row.slug },
      parent: row.parent ? (await categoryByRef(row.parent, 'parent'))._id : undefined,
      description: localizedCells(row, 'description', doc?.description),
      icon: row.icon || undefined,
      order: numberCell(row, 'order', { integer: true }),
      status: enumCell(row, 'status', PUBLISH_STATUSES),
    }),
  async *rows() {
    for await (const item of Category.find(LIVE).populate('parent', 'slug').lean().cursor()) {
      yield {
        slug: item.slug.en,
        ...localizedOut('name', item.name),
        parent: item.parent?.slug.en ?? '',
        ...localizedOut('description', item.description),
        icon: item.icon,
        order: item.order,
        status: item.status,
      };
    }
  },
};
