/** Free-text vehicle lookup ("BMW X5 2020", "კამრი 2.5", "E90 330i") over catalogued variants. */
import { LIVE } from '@lumen/server-core/common/plugins';
import { escapeRegex } from '@lumen/server-core/common/text';
import { Engine } from '@lumen/server-core/modules/vehicles/vehicle.models';
import { EXACT, wordScore, wordsOf } from './spelling.js';
import { vehicleIndex } from './vehicleIndex.js';
import { parseVehicleQuery } from './vehicleQuery.js';

const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 30;
const MAX_GENERATIONS = 80;
const MAX_ENGINES = 1000;
const ENGINE_FIELDS =
  'generation name code fuel displacementCc powerKw transmissions drivetrains yearFrom yearTo';

const inYears = ({ yearFrom, yearTo }, year) =>
  !year || ((!yearFrom || yearFrom <= year) && (!yearTo || yearTo >= year));
const sum = (values) => values.reduce((total, value) => total + value, 0);

/** Scores of every term against make, model and generation; the first two are shared, so remembered. */
function nameScorer(terms, options) {
  const known = new Map();
  const scoresOf = (doc) => {
    if (!known.has(doc))
      known.set(
        doc,
        terms.map(({ forms }) => wordScore(forms, doc.words, options)),
      );
    return known.get(doc);
  };
  return ({ make, model, words }) => {
    const [ofMake, ofModel] = [scoresOf(make), scoresOf(model)];
    return terms.map(({ forms }, index) => Math.max(ofMake[index], ofModel[index], wordScore(forms, words)));
  };
}

const matchesAttribute = ({ attributes }, engine) =>
  attributes.some(({ path, values }) => [engine[path]].flat().some((value) => values.includes(value)));
const matchesDisplacement = ({ litres, pattern }, engine) =>
  Boolean(litres) &&
  ((engine.displacementCc && (engine.displacementCc / 1000).toFixed(1) === litres) ||
    pattern.test(engine.name));

function engineScore(term, engine, words) {
  if (matchesAttribute(term, engine) || matchesDisplacement(term, engine)) return EXACT;
  return wordScore(term.forms, words);
}

/** The database condition for engines a term can match; slightly wider than `engineScore`. */
function engineCondition({ forms, attributes, litres, pattern }) {
  // A name can contain separators the visitor leaves out: "xDrive 40i", "C-200".
  const names = litres
    ? [pattern]
    : forms.map((form) => new RegExp(`(^|[\\s\\-/(])${[...form].map(escapeRegex).join('[\\s\\-]?')}`, 'i'));
  return {
    $or: [
      { name: { $in: names } },
      { code: { $in: names } },
      ...attributes.map(({ path, values }) => ({ [path]: { $in: values } })),
      ...(litres ? [{ displacementCc: { $gte: litres * 1000 - 50, $lte: litres * 1000 + 50 } }] : []),
    ],
  };
}

const findEngines = (condition) =>
  Engine.find({ ...LIVE, ...condition })
    .select(ENGINE_FIELDS)
    .lean();

/** Engines of candidates whose names explain the same terms; `open` are the terms left to explain. */
async function enginesOf(candidates, open, isAnyVehicle) {
  const ids = candidates.map(({ generation }) => generation._id);
  if (!open.length) return findEngines({ generation: { $in: ids } });
  const conditions = open.map(engineCondition);
  if (!isAnyVehicle) return findEngines({ generation: { $in: ids }, $and: conditions }).limit(MAX_ENGINES);
  const allowed = new Set(ids.map(String));
  const engines = await findEngines({ $and: conditions }).limit(MAX_ENGINES);
  return engines.filter(({ generation }) => allowed.has(String(generation)));
}

/** Without details, a make alone can have more generations than anybody reads. */
function limitExplained(candidates) {
  const isExplained = ({ scores }) => scores.every(Boolean);
  const explained = candidates.filter(isExplained).sort((a, b) => sum(b.scores) - sum(a.scores));
  return [...explained.slice(0, MAX_GENERATIONS), ...candidates.filter((item) => !isExplained(item))];
}

function variantsOf(candidate, engines, terms, year) {
  const { scores } = candidate;
  if (!engines) return scores.every(Boolean) ? [{ ...candidate, engine: null, score: sum(scores) }] : [];
  return engines
    .filter((engine) => inYears(engine, year))
    .flatMap((engine) => {
      const words = wordsOf(engine.name, engine.code);
      const best = terms.map((term, index) => Math.max(scores[index], engineScore(term, engine, words)));
      return best.every(Boolean) ? [{ ...candidate, engine, score: sum(best) }] : [];
    });
}

async function variantsOfGroup(group, terms, year) {
  const open = terms.filter((_, index) => !group[0].scores[index]);
  const engines = await enginesOf(group, open, open.length === terms.length);
  const byGeneration = Map.groupBy(engines, ({ generation }) => String(generation));
  return group.flatMap((candidate) =>
    variantsOf(candidate, byGeneration.get(String(candidate.generation._id)), terms, year),
  );
}

async function findVariants(index, { terms, year }, options) {
  if (!terms.length) return [];
  const scoresOf = nameScorer(terms, options);
  const candidates = index
    .filter(({ generation }) => inYears(generation, year))
    .map((entry) => ({ ...entry, scores: scoresOf(entry) }));
  const [unnamed, named] = [false, true].map((isNamed) =>
    candidates.filter(({ scores }) => scores.some(Boolean) === isNamed),
  );
  const groups = Map.groupBy(limitExplained(named), ({ scores }) => scores.map(Boolean).join());
  const variants = await Promise.all(
    [...groups.values()].map((group) => variantsOfGroup(group, terms, year)),
  );
  // An engine alone, such as "330i", is looked up in the whole catalog.
  if (variants.some(({ length }) => length) || !unnamed.length) return variants.flat();
  return variantsOfGroup(unnamed, terms, year);
}

/** The last year in the text is a year, unless a model has that name, as in "Peugeot 2008". */
function readings(index, terms) {
  const last = terms.findLastIndex(({ year }) => year);
  if (last < 0) return [{ terms, year: null }];
  const { year, text } = terms[last];
  const isName = index.some(({ model, words }) => model.words.includes(text) || words.includes(text));
  return [...(isName ? [{ terms, year: null }] : []), { terms: terms.toSpliced(last, 1), year }];
}

const byName = (a, b) => String(a ?? '').localeCompare(String(b ?? ''), 'en', { numeric: true });
const byRelevance = (a, b) =>
  b.score - a.score ||
  byName(a.make.name, b.make.name) ||
  byName(a.model.name, b.model.name) ||
  b.generation.yearFrom - a.generation.yearFrom ||
  byName(a.engine?.name, b.engine?.name);

function present({ make, model, generation, engine }, year) {
  const { model: _model, ...generationFields } = generation;
  const { generation: _generation, yearFrom: _from, yearTo: _to, ...engineFields } = engine ?? {};
  return {
    make: { _id: make._id, name: make.name },
    model: { _id: model._id, name: model.name },
    generation: generationFields,
    engine: engine ? engineFields : null,
    year,
  };
}

/** Exact variants, best first. Similar spellings are tried only when nothing matches as written. */
export async function searchVehicles({ q, limit }) {
  const terms = parseVehicleQuery(q);
  if (!terms.length) return [];
  const index = await vehicleIndex();
  const count = Math.min(Math.max(Number.parseInt(limit, 10) || DEFAULT_LIMIT, 1), MAX_LIMIT);
  for (const similar of [false, true])
    for (const reading of readings(index, terms)) {
      const variants = await findVariants(index, reading, { similar });
      if (variants.length)
        return variants
          .sort(byRelevance)
          .slice(0, count)
          .map((variant) => present(variant, reading.year));
    }
  return [];
}
