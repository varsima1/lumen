import { notFound } from '../../common/errors.js';
import { paginated, parsePagination } from '../../common/pagination.js';
import { bySlug } from '../../common/plugins.js';
import { attributeDefinitions, listPublicCategories } from '../categories/category.service.js';
import {
  annotateProducts,
  evidencedProducts,
  loadVehicle,
  vehiclesForProduct,
} from '../compatibility/compatibility.service.js';
import { MEDIA_SELECT } from '../media/media.model.js';
import { searchProvider } from '../search/provider.js';
import { correctQuery, parseQuery } from '../search/query.js';
import { getSettings } from '../settings/settings.service.js';
import { CARD_FIELDS, Product } from './product.model.js';
import { buildFilters, buildScope, buildSort, visibleProducts } from './product.query.js';

const PRICE_FIELDS = ['priceTetri', 'salePriceTetri', 'effectivePriceTetri', 'discounted'];
const CARD_POPULATE = [
  { path: 'brand', select: 'name slug' },
  { path: 'category', select: 'name slug icon' },
  { path: 'images', select: MEDIA_SELECT },
];

/** Removes every price when the company chose to hide them. Stock quantities are never public. */
export function toPublic(product, { showPrices }) {
  const { stock, trackStock, lowStockThreshold, popularity, search, status, deletedAt, __v, ...result } =
    product;
  result.images = (result.images ?? []).filter(Boolean);
  result.variants = result.variants?.map(({ stock: _stock, ...variant }) => variant);
  if (showPrices) return result;
  for (const target of [result, ...(result.variants ?? [])])
    for (const field of PRICE_FIELDS) delete target[field];
  return result;
}

const searchText = ({ q }) =>
  String(q ?? '')
    .trim()
    .slice(0, 120);

const MAX_HIGHLIGHTS = 3;

/** Localised values of the leading select attributes, shown as short facts on product cards. */
function highlights(product, categories) {
  const category = categories.find(({ _id }) => _id.equals(product.category?._id ?? product.category));
  const definitions = category ? attributeDefinitions(category, categories) : [];
  const label = (definition, value) => {
    const option = definition.options.find((item) => item.value === value);
    return option && Object.values(option.label ?? {}).some(Boolean) ? option.label : value;
  };
  return (product.attributes ?? [])
    .flatMap(({ key, value }) => {
      const definition = definitions.find(
        (item) => item.key === key && ['select', 'multiselect'].includes(item.type),
      );
      return definition ? [value].flat().map((item) => label(definition, item)) : [];
    })
    .slice(0, MAX_HIGHLIGHTS);
}

async function present(products, settings, vehicle) {
  const [annotated, categories] = await Promise.all([
    annotateProducts(products, vehicle),
    listPublicCategories(),
  ]);
  return annotated.map((product) => ({
    ...toPublic(product, settings),
    highlights: highlights(product, categories),
  }));
}

/** The vehicle named in a text query, when it is specific enough to evaluate evidence. */
async function vehicleFromIntent(intent) {
  const { generation, engine, year } = intent?.vehicle ?? {};
  return generation
    ? loadVehicle({ generation: String(generation._id), engine: engine && String(engine._id), year })
    : null;
}

/** Aggregations do not cast, so conditions are cast through an equivalent query first. */
export const castFilter = (filter) => Product.find(filter).cast(Product);

/**
 * Resolves URL parameters to conditions: `match` is the section and text that every count shares,
 * `filters` are the visitor's individual choices.
 */
export async function resolveSelection(query, settings, q = searchText(query)) {
  const intent = q ? await parseQuery(q) : null;
  const vehicle = (await loadVehicle(query)) ?? (await vehicleFromIntent(intent));
  const evidenced = vehicle ? await evidencedProducts(vehicle, ['verified', 'needs_info']) : [];
  const [scope, filters] = await Promise.all([buildScope(query), buildFilters(query, settings)]);
  const shared = [];
  if (query.compatible === 'true' && vehicle)
    shared.push({ _id: { $in: await evidencedProducts(vehicle, ['verified']) } });
  if (intent) shared.push(searchProvider.textMatch(intent, evidenced));
  return {
    intent,
    vehicle,
    evidenced,
    match: { ...scope, ...(shared.length && { $and: shared }) },
    filters: filters.map(({ facet, condition }) => ({ facet, condition: castFilter(condition) })),
  };
}

async function runQuery(query, q, settings) {
  const page = parsePagination(query, { defaultLimit: 24, maxLimit: 60 });
  const { intent, vehicle, evidenced, match, filters } = await resolveSelection(query, settings, q);
  const conditions = [match, ...filters.map(({ condition }) => condition)];
  const filter = castFilter(conditions.length > 1 ? { $and: conditions } : match);
  const [products, total] = await Promise.all([
    searchProvider.search({
      match: filter,
      intent,
      boostIds: evidenced,
      sort: buildSort(query.sort, { ...settings, hasQuery: Boolean(intent) }),
      skip: page.skip,
      limit: page.limit,
    }),
    searchProvider.count(filter),
  ]);
  await Product.populate(products, CARD_POPULATE);
  return { ...paginated(await present(products, settings, vehicle), total, page), intent, vehicle };
}

/** Lists products. A misspelt query without results is retried once with corrected words. */
export async function listProducts(query) {
  const settings = await getSettings();
  const q = searchText(query);
  const result = await runQuery(query, q, settings);
  if (!q || result.meta.total) return result;
  const correctedQuery = await correctQuery(q);
  if (!correctedQuery) return result;
  const retry = await runQuery(query, correctedQuery, settings);
  return retry.meta.total || retry.intent.vehicle ? { ...retry, correctedQuery } : result;
}

export async function productsByIds(ids, query) {
  const settings = await getSettings();
  const products = await Product.find({ ...(await visibleProducts()), _id: { $in: ids } })
    .select(`${CARD_FIELDS} variants specifications`)
    .populate(CARD_POPULATE)
    .lean();
  return present(products, settings, await loadVehicle(query));
}

export async function getProduct(slug, query) {
  const [settings, visible] = await Promise.all([getSettings(), visibleProducts()]);
  const product = await Product.findOne({ ...visible, ...bySlug(slug) })
    .populate([
      { path: 'brand', select: 'name slug logo country', populate: { path: 'logo', select: MEDIA_SELECT } },
      {
        path: 'category',
        select: 'name slug icon ancestors requiresCompatibility',
        populate: { path: 'ancestors', select: 'name slug' },
      },
      { path: 'images', select: MEDIA_SELECT },
      { path: 'documents.media', select: MEDIA_SELECT },
      { path: 'relatedProducts', match: visible, select: CARD_FIELDS, populate: CARD_POPULATE },
      { path: 'alternatives', match: visible, select: CARD_FIELDS, populate: CARD_POPULATE },
    ])
    .lean();
  if (!product) throw notFound('product_not_found');
  const [categories, vehicles, vehicle] = await Promise.all([
    listPublicCategories(),
    vehiclesForProduct(product._id),
    loadVehicle(query),
  ]);
  const [[main], related, alternatives] = await Promise.all([
    present([product], settings, vehicle),
    present(product.relatedProducts, settings, vehicle),
    present(product.alternatives, settings, vehicle),
  ]);
  const category = categories.find(({ _id }) => _id.equals(product.category._id));
  return {
    ...main,
    relatedProducts: related,
    alternatives,
    attributeDefinitions: category ? attributeDefinitions(category, categories) : [],
    vehicles,
  };
}
