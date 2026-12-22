/** Turns a visitor's query into structured search intent: codes, vehicle, year and product words. */
import { cached } from '../../common/cache.js';
import {
  anyStartsWith,
  editDistance,
  escapeRegex,
  normalizeCode,
  queryTerms,
  stem,
  tokenize,
  transliterate,
  trigrams,
} from '../../common/text.js';
import { Engine, VehicleGeneration, VehicleMake, VehicleModel } from '../vehicles/vehicle.models.js';
import { SearchSynonym, SearchTerm } from './search.models.js';

const YEAR = /^(19[5-9]\d|20\d\d)$/;
const live = { deletedAt: null };
const variantsOf = (term) => [...new Set([term, transliterate(term)])];

const loadMakes = () =>
  cached('search:makes', 60_000, () => VehicleMake.find(live).select('name aliases').lean());
const loadSynonyms = () =>
  cached('search:synonyms', 60_000, () => SearchSynonym.find({ active: true }).select('terms').lean());

/** Returns the query terms used by `name` when every word of the name occurs in the query. */
function coveredTerms(name, terms) {
  const used = [];
  for (const word of tokenize(name)) {
    const term = terms.find((candidate) => variantsOf(candidate).includes(word));
    if (!term) return null;
    used.push(term);
  }
  return used.length ? used : null;
}

function bestMatch(records, terms) {
  let best = null;
  for (const record of records) {
    for (const name of [record.name, ...(record.aliases ?? [])]) {
      const used = coveredTerms(name, terms);
      if (used && used.length > (best?.used.length ?? 0)) best = { record, used };
    }
  }
  return best;
}

async function findModel(make, terms) {
  const words = terms.flatMap(variantsOf).map(escapeRegex);
  const pattern = new RegExp(`(^|[\\s-])(${words.join('|')})([\\s-]|$)`, 'i');
  const candidates = await VehicleModel.find({
    ...live,
    ...(make && { make: make._id }),
    $or: [{ name: pattern }, { aliases: pattern }],
  })
    .limit(80)
    .populate('make', 'name')
    .lean();
  const match = bestMatch(candidates, terms);
  // A lone number such as "3" is too vague to identify a model without its manufacturer.
  return match && (make || !match.used.every((term) => /^\d{1,2}$/.test(term))) ? match : null;
}

const isNamed = (value, term) => Boolean(value) && normalizeCode(value) === term;
const inYear =
  (year) =>
  ({ yearFrom, yearTo }) =>
    yearFrom <= year && (!yearTo || yearTo >= year);

/** Engine designations such as "330i" identify a vehicle even when the model is not mentioned. */
async function findEngine(terms, { generationIds, make }) {
  if (!terms.length) return null;
  const engines = await Engine.find({
    ...live,
    ...(generationIds && { generation: { $in: generationIds } }),
    name: { $in: terms.map((term) => new RegExp(`^${[...term].map(escapeRegex).join('[\\s-]?')}$`, 'i')) },
  })
    .select('name generation')
    .limit(20)
    .populate({ path: 'generation', populate: { path: 'model', populate: { path: 'make', select: 'name' } } })
    .lean();
  return (
    engines.find(
      ({ generation }) => generation?.model?.make && (!make || generation.model.make._id.equals(make._id)),
    ) ?? null
  );
}

/** Narrows a model to one generation by its code, or by year when that is unambiguous. */
async function findGeneration(model, year, terms) {
  const generations = await VehicleGeneration.find({ ...live, model: model._id }).lean();
  const byCode = generations.find(({ code, name }) =>
    terms.some((term) => isNamed(code, term) || isNamed(name, term)),
  );
  const candidates = year ? generations.filter(inYear(year)) : generations;
  return { generations, generation: byCode ?? (candidates.length === 1 ? candidates[0] : null) };
}

async function detectVehicle(terms) {
  const makeMatch = bestMatch(await loadMakes(), terms);
  const make = makeMatch?.record ?? null;
  const used = new Set(makeMatch?.used);
  const unused = () => terms.filter((term) => !used.has(term));

  const modelMatch = unused().length ? await findModel(make, unused()) : null;
  modelMatch?.used.forEach((term) => used.add(term));
  let model = modelMatch?.record ?? null;

  const yearTerm = make || model ? unused().find((term) => YEAR.test(term)) : undefined;
  if (yearTerm) used.add(yearTerm);
  const year = yearTerm ? Number(yearTerm) : null;

  let generation = null;
  let generations = null;
  if (model) {
    ({ generation, generations } = await findGeneration(model, year, unused()));
    for (const term of unused())
      if (generation && (isNamed(generation.code, term) || isNamed(generation.name, term))) used.add(term);
  }
  const engine =
    make || model
      ? await findEngine(unused(), {
          make,
          generationIds: (generation ? [generation] : generations)?.map(({ _id }) => _id),
        })
      : null;
  if (engine) {
    generation = engine.generation;
    model ??= generation.model;
    used.add(unused().find((term) => isNamed(engine.name, term)));
  }
  if (!make && !model) return { vehicle: null, rest: terms };
  return { vehicle: { make: make ?? model.make, model, year, generation, engine }, rest: unused() };
}

/** A single word that may be a part number, so that "oil filter FLT-409" is found by its code. */
const isCode = (term) => term.length >= 4 && /\d/.test(term);
const codePrefix = (term) => ({ 'search.codes': anyStartsWith(term) });

const prefix = (word) => ({ 'search.tokens': anyStartsWith(stem(word)) });
const allWords = (words) => (words.length === 1 ? prefix(words[0]) : { $and: words.map(prefix) });

/** Builds one condition per concept; synonyms and transliterations are alternatives of a concept. */
async function conditionsFor(terms) {
  const synonyms = await loadSynonyms();
  const conditions = [];
  const remaining = [...terms];

  const expansions = (matches) =>
    synonyms
      .filter(({ terms: list }) => list.some(matches))
      .flatMap(({ terms: list }) => list.map(queryTerms))
      .filter((words) => words.length);

  // Multi-word synonyms ("engine oil") are consumed as a single concept.
  for (const phrase of synonyms
    .flatMap(({ terms: list }) => list)
    .filter((item) => queryTerms(item).length > 1)) {
    const words = queryTerms(phrase);
    const positions = words.map((word) => remaining.findIndex((term) => stem(term) === stem(word)));
    if (positions.includes(-1)) continue;
    conditions.push({ $or: [words, ...expansions((item) => item === phrase)].map(allWords) });
    for (const word of words)
      remaining.splice(
        remaining.findIndex((term) => stem(term) === stem(word)),
        1,
      );
  }
  for (const term of remaining) {
    const alternatives = [
      ...variantsOf(term).map((word) => [word]),
      ...expansions((item) => stem(queryTerms(item).join(' ')) === stem(term)),
    ];
    conditions.push({ $or: [...alternatives.map(allWords), ...(isCode(term) ? [codePrefix(term)] : [])] });
  }
  return conditions;
}

export async function parseQuery(q) {
  const terms = queryTerms(q);
  const { vehicle, rest } = terms.length ? await detectVehicle(terms) : { vehicle: null, rest: [] };
  return {
    terms,
    code: normalizeCode(q),
    exactCodes: [...new Set([normalizeCode(q), ...terms.filter(isCode)])],
    vehicle,
    productTerms: rest,
    conditions: await conditionsFor(rest),
  };
}

async function correctTerm(term) {
  if (term.length < 4 || /^\d+$/.test(term)) return term;
  const known = await SearchTerm.exists({ _id: { $regex: `^${escapeRegex(stem(term))}` } });
  if (known) return term;
  const grams = trigrams(term);
  const candidates = await SearchTerm.aggregate([
    { $match: { grams: { $in: grams } } },
    { $addFields: { overlap: { $size: { $setIntersection: ['$grams', grams] } } } },
    { $sort: { overlap: -1, weight: -1 } },
    { $limit: 40 },
    { $project: { weight: 1 } },
  ]);
  const allowed = term.length > 7 ? 3 : term.length > 4 ? 2 : 1;
  const ranked = candidates
    .map(({ _id, weight }) => ({ _id, weight, distance: editDistance(term, _id) }))
    .filter(({ distance }) => distance <= allowed);
  ranked.sort((a, b) => a.distance - b.distance || b.weight - a.weight);
  return ranked[0]?._id ?? term;
}

/** Spelling suggestion, or null when nothing closer is known. */
export async function correctQuery(q) {
  const terms = queryTerms(q);
  const corrected = await Promise.all(terms.map(correctTerm));
  return corrected.some((term, index) => term !== terms[index]) ? corrected.join(' ') : null;
}
