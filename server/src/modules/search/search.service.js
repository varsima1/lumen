import { cached } from '@lumen/server-core/common/cache';
import { LANGUAGES } from '@lumen/server-core/common/localized';
import { PUBLISHED } from '@lumen/server-core/common/plugins';
import { escapeRegex, queryTerms, stem, transliterate } from '@lumen/server-core/common/text';
import { addDays, localNow } from '@lumen/server-core/modules/bookings/schedule';
import { Brand } from '@lumen/server-core/modules/brands/brand.model';
import { Category } from '@lumen/server-core/modules/categories/category.model';
import { Post } from '@lumen/server-core/modules/content/content.models';
import { MEDIA_SELECT } from '@lumen/server-core/modules/media/media.model';
import { listProducts } from '@lumen/server-core/modules/products/product.service';
import { Service } from '@lumen/server-core/modules/services/service.model';
import { VehicleGeneration, VehicleModel } from '@lumen/server-core/modules/vehicles/vehicle.models';
import { afterResponse } from '../../common/background.js';
import { SearchQuery, SearchTerm } from '@lumen/server-core/modules/search/search.models';

/** Every query word must occur in one of the localized paths. */
function wordsIn(paths, q) {
  const words = queryTerms(q);
  if (!words.length) return null;
  return {
    $and: words.map((word) => ({
      $or: paths.flatMap((path) =>
        [...new Set([stem(word), transliterate(word)])].map((term) => ({
          [path]: { $regex: escapeRegex(term), $options: 'i' },
        })),
      ),
    })),
  };
}
const localizedPaths = (...fields) => fields.flatMap((field) => LANGUAGES.map((lang) => `${field}.${lang}`));

const IMAGE = { path: 'image', select: MEDIA_SELECT };

function findPublished(Model, paths, q, select, limit, populate = []) {
  const condition = wordsIn(paths, q);
  return condition
    ? Model.find({ ...PUBLISHED, ...condition })
        .select(select)
        .limit(limit)
        .populate(populate)
        .lean()
    : [];
}

/** Vehicles named in the query, as links into the compatibility finder. */
async function vehicleHits(vehicle, limit = 4) {
  if (!vehicle?.model) {
    if (!vehicle?.make) return [];
    const models = await VehicleModel.find({ make: vehicle.make._id, deletedAt: null })
      .sort({ name: 1 })
      .limit(limit)
      .lean();
    return models.map((model) => ({ make: vehicle.make, model: { _id: model._id, name: model.name } }));
  }
  const model = { _id: vehicle.model._id, name: vehicle.model.name };
  const generations = vehicle.generation
    ? [vehicle.generation]
    : await VehicleGeneration.find({ model: model._id, deletedAt: null })
        .sort({ yearFrom: -1 })
        .limit(limit)
        .lean();
  return generations.map(({ _id, name, code, yearFrom, yearTo }) => ({
    make: { _id: vehicle.make._id, name: vehicle.make.name },
    model,
    generation: { _id, name, code, yearFrom, yearTo },
    engine: vehicle.engine,
    year: vehicle.year,
  }));
}

function related(q, limits) {
  return Promise.all([
    findPublished(Category, localizedPaths('name'), q, 'name slug icon image', limits.categories, IMAGE),
    findPublished(Brand, ['name'], q, 'name slug', limits.brands),
    findPublished(Service, localizedPaths('name', 'summary'), q, 'name slug icon summary', limits.services),
    findPublished(
      Post,
      localizedPaths('title', 'excerpt'),
      q,
      'title slug excerpt publishedAt',
      limits.posts,
    ),
  ]).then(([categories, brands, services, posts]) => ({ categories, brands, services, posts }));
}

async function logQuery(q, lang, results) {
  const query = q.toLowerCase().replace(/\s+/g, ' ').trim();
  // Long digit runs may be phone numbers or VINs and are not recorded.
  if (query.length < 2 || /\d{7,}/.test(query) || /@/.test(query) || /^[a-z0-9]{17}$/.test(query)) return;
  await SearchQuery.updateOne(
    { query, day: localNow().date },
    { $inc: { count: 1 }, $set: { results, lang, updatedAt: new Date() } },
    { upsert: true },
  );
}

export async function search(query) {
  const q = String(query.q ?? '')
    .trim()
    .slice(0, 120);
  if (!q) return { data: [], meta: { page: 1, limit: 24, total: 0, pages: 1 }, related: null };
  const { intent, vehicle, ...products } = await listProducts(query);
  const effective = products.correctedQuery ?? q;
  const [hits, vehicles] = await Promise.all([
    related(effective, { categories: 6, brands: 6, services: 6, posts: 6 }),
    vehicleHits(intent.vehicle, 6),
  ]);
  if (products.meta.page === 1)
    afterResponse(logQuery(q, LANGUAGES.includes(query.lang) ? query.lang : undefined, products.meta.total));
  return {
    ...products,
    terms: intent.terms,
    related: { ...hits, vehicles },
    popular: products.meta.total ? [] : await popularSearches(),
  };
}

export const popularSearches = () =>
  cached('search:popular', 300_000, async () => {
    const rows = await SearchQuery.aggregate([
      { $match: { day: { $gte: addDays(localNow().date, -30) }, results: { $gt: 0 } } },
      { $group: { _id: '$query', count: { $sum: '$count' } } },
      { $match: { count: { $gte: 3 } } },
      { $sort: { count: -1 } },
      { $limit: 8 },
    ]);
    return rows.map(({ _id }) => _id);
  });

export async function suggestions(query) {
  const q = String(query.q ?? '')
    .trim()
    .slice(0, 80);
  if (q.length < 2)
    return {
      products: [],
      categories: [],
      brands: [],
      services: [],
      posts: [],
      vehicles: [],
      completions: [],
      popular: await popularSearches(),
    };
  const last = queryTerms(q).at(-1) ?? '';
  const [{ data, intent, correctedQuery }, completions] = await Promise.all([
    listProducts({ q, limit: 5 }),
    last.length >= 2
      ? SearchTerm.find({ _id: { $regex: `^${escapeRegex(last)}`, $ne: last } })
          .sort({ weight: -1 })
          .limit(4)
          .select('_id')
          .lean()
      : [],
  ]);
  const [hits, vehicles] = await Promise.all([
    related(correctedQuery ?? q, { categories: 3, brands: 3, services: 2, posts: 2 }),
    vehicleHits(intent.vehicle, 3),
  ]);
  return {
    products: data,
    ...hits,
    vehicles,
    correctedQuery,
    terms: intent.terms,
    completions: completions.map(({ _id }) => _id),
    popular: [],
  };
}
