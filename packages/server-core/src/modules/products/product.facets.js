/** Filter values with counts for the current product selection. */
import { cachedByVisitor } from '../../common/cache.js';
import { attributeDefinitions, listPublicCategories } from '../categories/category.service.js';
import { Brand } from '../brands/brand.model.js';
import { getSettings } from '../settings/settings.service.js';
import { Product } from './product.model.js';
import { selectionKey } from './product.params.js';
import { castFilter, resolveSelection } from './product.service.js';

const MAX_VALUES = 60;
const MAX_ATTRIBUTE_VALUES = 400;

const countBy = (path, unwind) => [
  ...(unwind ? [{ $unwind: unwind }] : []),
  { $match: { [path]: { $nin: [null, ''] } } },
  { $group: { _id: `$${path}`, count: { $sum: 1 } } },
  { $sort: { count: -1, _id: 1 } },
  { $limit: MAX_VALUES },
];

/** A product counts once per size it is sold in, its variants included, like the filter does. */
const COUNT_PACKAGES = [
  {
    $project: {
      size: { $setUnion: [['$packageSize'], { $ifNull: ['$variants.packageSize', []] }] },
    },
  },
  ...countBy('size', '$size'),
];

const countAttributes = (key) => [
  { $unwind: '$attributes' },
  ...(key ? [{ $match: { 'attributes.key': key } }] : []),
  { $unwind: '$attributes.value' },
  { $group: { _id: { key: '$attributes.key', value: '$attributes.value' }, count: { $sum: 1 } } },
  { $sort: { '_id.value': 1 } },
  { $limit: MAX_ATTRIBUTE_VALUES },
  { $group: { _id: '$_id.key', values: { $push: { value: '$_id.value', count: '$count' } } } },
];

const PRICE_RANGE = [
  { $match: { effectivePriceTetri: { $ne: null } } },
  {
    $group: { _id: null, min: { $min: '$effectivePriceTetri' }, max: { $max: '$effectivePriceTetri' } },
  },
];

/** Every facet applies all active filters except the visitor's own selection in that facet. */
function facetStage(filters, selectedAttributes) {
  const matching = (facet, stages) => {
    const others = filters.filter((filter) => filter.facet !== facet).map(({ condition }) => condition);
    return [...(others.length ? [{ $match: { $and: others } }] : []), ...stages];
  };
  const brand = {
    from: Brand.collection.name,
    localField: '_id',
    foreignField: '_id',
    as: 'brand',
  };
  return {
    brands: matching('brands', [
      ...countBy('brand'),
      { $lookup: brand },
      { $unwind: '$brand' },
      { $project: { count: 1, name: '$brand.name', slug: '$brand.slug' } },
    ]),
    // Which characteristics can be filtered depends on the section, not on the current selection.
    scopeCategories: countBy('category'),
    categories: matching(null, countBy('category')),
    availability: matching('availability', countBy('availability')),
    packages: matching('packages', COUNT_PACKAGES),
    approvals: matching('approvals', countBy('approvals.standard', '$approvals')),
    price: matching('price', PRICE_RANGE),
    discounted: matching('discounted', [{ $match: { discounted: true } }, { $count: 'count' }]),
    attributes: matching(null, countAttributes()),
    ...Object.fromEntries(
      selectedAttributes.map((key) => [`selected_${key}`, matching(`attr.${key}`, countAttributes(key))]),
    ),
  };
}

function filterableAttributes(categoryIds, categories) {
  const inScope = categories.filter(({ _id }) => categoryIds.some((id) => _id.equals(id)));
  const definitions = inScope.flatMap((category) => attributeDefinitions(category, categories));
  return new Map(
    definitions
      .filter(({ filterable, type }) => filterable && type !== 'text')
      .map((definition) => [definition.key, definition]),
  );
}

async function loadFacets(query) {
  const settings = await getSettings();
  const { match, filters } = await resolveSelection(query, settings);
  const selected = filters.flatMap(({ facet }) => (facet?.startsWith('attr.') ? [facet.slice(5)] : []));
  const [[facets], categories] = await Promise.all([
    Product.aggregate([{ $match: castFilter(match) }, { $facet: facetStage(filters, selected) }]),
    listPublicCategories(),
  ]);
  const definitions = filterableAttributes(
    facets.scopeCategories.map(({ _id }) => _id),
    categories,
  );
  const attributes = [
    ...facets.attributes.filter(({ _id }) => !selected.includes(_id)),
    ...selected.flatMap((key) => facets[`selected_${key}`]),
  ];
  return {
    brands: facets.brands,
    categories: facets.categories,
    availability: facets.availability,
    packages: facets.packages,
    approvals: facets.approvals,
    price: settings.showPrices ? (facets.price[0] ?? null) : null,
    discounted: settings.showPrices ? (facets.discounted[0]?.count ?? 0) : 0,
    attributes: [...definitions.values()].flatMap((definition) => {
      const row = attributes.find(({ _id }) => _id === definition.key);
      return row ? [{ ...definition, values: row.values }] : [];
    }),
  };
}

export const productFacets = (query) =>
  cachedByVisitor(`facets:${selectionKey(query)}`, 30_000, () => loadFacets(query));
