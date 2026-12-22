import { invalid } from '@lumen/server-core/common/errors';
import { LANGUAGES } from '@lumen/server-core/common/localized';
import { defineResource } from '../../common/resource.js';
import { effectiveAttributes } from '@lumen/server-core/modules/categories/category.service';
import { Brand } from '@lumen/server-core/modules/brands/brand.model';
import { Category } from '@lumen/server-core/modules/categories/category.model';
import { Compatibility } from '@lumen/server-core/modules/compatibility/compatibility.model';
import { Offer } from '@lumen/server-core/modules/content/content.models';
import { MEDIA_SELECT } from '@lumen/server-core/modules/media/media.model';
import { notifyStaff } from '../notifications/notification.service.js';
import { indexProduct } from '../search/indexer.js';
import { redirectSlugChange } from '../seo/redirects.js';
import { Product } from '@lumen/server-core/modules/products/product.model';

const isBlank = (value) =>
  value === undefined || value === null || value === '' || (Array.isArray(value) && !value.length);

function castAttribute(definition, raw) {
  const allowed = new Set(definition.options.map(({ value }) => value));
  switch (definition.type) {
    case 'number': {
      const number = Number(raw);
      return Number.isFinite(number) ? number : undefined;
    }
    case 'boolean':
      return raw === true || raw === 'true';
    case 'select':
      return allowed.has(String(raw)) ? String(raw) : undefined;
    case 'multiselect': {
      const values = [raw].flat().map(String);
      return values.every((value) => allowed.has(value)) ? values : undefined;
    }
    default:
      return String(raw).trim().slice(0, 300);
  }
}

/** Validates attribute values against the schema configured on the product's category. */
export async function castAttributes(categoryId, attributes = []) {
  const definitions = await effectiveAttributes(categoryId);
  const provided = new Map(attributes.map(({ key, value }) => [key, value]));
  const fields = {};
  const result = [];
  for (const definition of definitions) {
    const raw = provided.get(definition.key);
    if (isBlank(raw)) {
      if (definition.required) fields[`attributes.${definition.key}`] = 'required';
      continue;
    }
    const value = castAttribute(definition, raw);
    if (value === undefined) fields[`attributes.${definition.key}`] = 'invalid';
    else result.push({ key: definition.key, value });
  }
  if (Object.keys(fields).length) throw invalid(fields);
  return result;
}

const PRODUCT_CARD = { select: 'name sku images', populate: { path: 'images', select: MEDIA_SELECT } };

export const productResource = defineResource({
  name: 'products',
  model: Product,
  permission: 'catalog',
  search: ['sku', 'barcode', 'oemNumbers', 'alternativeNumbers', ...LANGUAGES.map((lang) => `name.${lang}`)],
  filters: ['status', 'brand', 'category', 'availability', 'featured', 'discounted'],
  bulkFields: ['status', 'featured', 'availability'],
  readOnly: ['effectivePriceTetri', 'discounted', 'popularity', 'search'],
  projection:
    'name slug sku brand category images priceTetri salePriceTetri availability stock trackStock status featured isSample updatedAt deletedAt',
  listPopulate: [
    { path: 'brand', select: 'name' },
    { path: 'category', select: 'name' },
    { path: 'images', select: MEDIA_SELECT },
  ],
  populate: [
    { path: 'brand', select: 'name' },
    { path: 'category', select: 'name' },
    { path: 'images', select: MEDIA_SELECT },
    { path: 'documents.media', select: MEDIA_SELECT },
    { path: 'relatedProducts', ...PRODUCT_CARD },
    { path: 'alternatives', ...PRODUCT_CARD },
  ],
  references: [
    { model: Compatibility, path: 'product', name: 'compatibility' },
    { model: Offer, path: 'products', name: 'offers' },
  ],
  requires: [
    { model: Brand, path: 'brand' },
    { model: Category, path: 'category' },
  ],
  async prepare(data, { doc }) {
    if (data.attributes || data.category) {
      const attributes = data.attributes ?? doc.attributes;
      data.attributes = await castAttributes(data.category ?? doc.category, attributes);
    }
    doc.set(data);
    if (doc.brand && doc.category) await indexProduct(doc);
    return data;
  },
  async afterSave(doc, { previous }) {
    await redirectSlugChange('products', previous, doc);
    const wasLow = previous && previous.trackStock && previous.stock <= previous.lowStockThreshold;
    if (doc.trackStock && doc.stock <= doc.lowStockThreshold && !wasLow) {
      await notifyStaff({
        type: 'low_stock',
        permission: 'catalog:read',
        params: { sku: doc.sku, stock: doc.stock },
        link: `/products/${doc.id}`,
      });
    }
  },
});
