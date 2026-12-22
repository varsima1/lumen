/** Translates public URL parameters into MongoDB conditions. Values are always cast to primitives. */
import { AVAILABILITY } from '@lumen/shared-contracts/enums';
import { cached } from '../../common/cache.js';
import { bySlug, PUBLISHED } from '../../common/plugins.js';
import { isObjectId } from '../../common/validators.js';
import { Brand } from '../brands/brand.model.js';
import { Category } from '../categories/category.model.js';
import { subtreeIds } from '../categories/category.service.js';
import { Offer } from '../content/content.models.js';
import { ATTRIBUTE_PARAM } from './product.params.js';
import { Product } from './product.model.js';

const missingFrom = (published, used) => {
  const known = new Set(published.map(String));
  return used.filter((id) => !known.has(String(id)));
};

/**
 * Filter for products a visitor can open. Products are normally in a published category and of a
 * published brand; the few that are not would lead to pages without either, so they are left out.
 */
export const visibleProducts = () =>
  cached('visible-products', 60_000, async () => {
    const [usedCategories, usedBrands, categories, brands] = await Promise.all([
      Product.distinct('category', PUBLISHED),
      Product.distinct('brand', PUBLISHED),
      Category.distinct('_id', PUBLISHED),
      Brand.distinct('_id', PUBLISHED),
    ]);
    const hiddenCategories = missingFrom(categories, usedCategories);
    const hiddenBrands = missingFrom(brands, usedBrands);
    return {
      ...PUBLISHED,
      ...(hiddenCategories.length && { category: { $nin: hiddenCategories } }),
      ...(hiddenBrands.length && { brand: { $nin: hiddenBrands } }),
    };
  });

const list = (value) =>
  String(value ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 30);
const toTetri = (value) => {
  const amount = Number.parseFloat(value);
  return Number.isFinite(amount) && amount >= 0 ? Math.round(amount * 100) : null;
};

function priceCondition({ priceMin, priceMax }) {
  const [min, max] = [toTetri(priceMin), toTetri(priceMax)];
  if (min === null && max === null) return null;
  return {
    effectivePriceTetri: {
      $ne: null,
      ...(min !== null && { $gte: min }),
      ...(max !== null && { $lte: max }),
    },
  };
}

/** `attr.viscosity=5W-30,0W-20`, `attr.length=100..300` or `attr.low_ash=true`. */
function attributeFilters(query) {
  return Object.entries(query)
    .filter(([key, value]) => ATTRIBUTE_PARAM.test(key) && value)
    .slice(0, 12)
    .map(([param, raw]) => {
      const range = /^(-?[\d.]*)\.\.(-?[\d.]*)$/.exec(String(raw));
      let value = {
        $in: list(raw).flatMap((item) =>
          item === 'true' ? [true, item] : item === 'false' ? [false, item] : [item],
        ),
      };
      if (range)
        value = { ...(range[1] && { $gte: Number(range[1]) }), ...(range[2] && { $lte: Number(range[2]) }) };
      return {
        facet: param,
        condition: { attributes: { $elemMatch: { key: param.slice(5), value } } },
      };
    });
}

/** The scope (category/brand) decides which facets exist; `filters` narrows inside that scope. */
export async function buildScope(query) {
  const scope = { ...(await visibleProducts()) };
  if (query.category) {
    const category = await Category.findOne({ ...PUBLISHED, ...bySlug(query.category) })
      .select('_id')
      .lean();
    scope.category = { $in: category ? await subtreeIds(category._id) : [] };
  }
  if (isObjectId(query.offer)) {
    const offer = await Offer.findOne({ _id: query.offer, ...PUBLISHED })
      .select('products')
      .lean();
    scope._id = { $in: offer?.products ?? [] };
  }
  return scope;
}

/**
 * Conditions of the active filters. Each one names the facet it belongs to, so that the counts of a
 * facet can ignore the visitor's own selection in it.
 */
export async function buildFilters(query, { showPrices }) {
  const filters = attributeFilters(query);
  const add = (facet, condition) => condition && filters.push({ facet, condition });
  const brands = list(query.brand);
  if (brands.length)
    add('brands', {
      brand: { $in: await Brand.find({ slug: { $in: brands }, ...PUBLISHED }).distinct('_id') },
    });
  const availability = list(query.availability).filter((value) => AVAILABILITY.includes(value));
  if (availability.length) add('availability', { availability: { $in: availability } });
  if (showPrices && query.discount === 'true') add('discounted', { discounted: true });
  if (query.featured === 'true') add('featured', { featured: true });
  const packages = list(query.package);
  if (packages.length)
    add('packages', {
      $or: [{ packageSize: { $in: packages } }, { 'variants.packageSize': { $in: packages } }],
    });
  const approvals = list(query.approval);
  if (approvals.length)
    add('approvals', {
      approvals: {
        $elemMatch: {
          standard: { $in: approvals },
          ...(query.approvedOnly === 'true' && { level: 'approved' }),
        },
      },
    });
  if (showPrices) add('price', priceCondition(query));
  return filters;
}

export function buildSort(sort, { showPrices, hasQuery }) {
  const options = {
    newest: { createdAt: -1, _id: -1 },
    popular: { popularity: -1, _id: -1 },
    ...(showPrices && {
      price_asc: { hasPrice: -1, effectivePriceTetri: 1, _id: 1 },
      price_desc: { effectivePriceTetri: -1, _id: 1 },
    }),
  };
  // Own keys only: `?sort=constructor` must not reach the prototype.
  if (Object.hasOwn(options, sort ?? '')) return options[sort];
  return hasQuery ? { score: -1, _id: -1 } : { featured: -1, popularity: -1, _id: -1 };
}
