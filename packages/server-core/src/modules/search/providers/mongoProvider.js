/**
 * Default search provider. A provider exposes `textMatch(intent, evidencedIds)`,
 * `search({ match, intent, boostIds, sort, skip, limit })` and `count(match)`. An Atlas Search or
 * external engine can be added next to this file and selected in ../provider.js.
 */
import mongoose from 'mongoose';
import { anyStartsWith, escapeRegex, stem } from '../../../common/text.js';
import { CARD_FIELDS, Product } from '../../products/product.model.js';

const NAMES = {
  $concat: [
    { $ifNull: ['$name.ka', ''] },
    ' ',
    { $ifNull: ['$name.en', ''] },
    ' ',
    { $ifNull: ['$name.ru', ''] },
  ],
};
const when = (condition, points) => ({ $cond: [condition, points, 0] });

/** Exact part numbers rank first, then vehicle evidence, then words found in the product name. */
function scoreExpression({ exactCodes, productTerms }, boostIds) {
  const nameHits = productTerms.map((term) =>
    when({ $regexMatch: { input: NAMES, regex: escapeRegex(stem(term)), options: 'i' } }, 12),
  );
  return {
    $add: [
      when({ $ne: [{ $setIntersection: [exactCodes, { $ifNull: ['$search.codes', []] }] }, []] }, 1000),
      when({ $in: ['$_id', boostIds] }, 100),
      when('$featured', 3),
      { $min: [{ $divide: [{ $ifNull: ['$popularity', 0] }, 20] }, 8] },
      ...nameHits,
    ],
  };
}

const projection = Object.fromEntries(CARD_FIELDS.split(' ').map((field) => [field, 1]));

export const mongoProvider = {
  name: 'mongodb',

  /** Conditions matching a parsed query: an exact or partial code, or every concept of the text. */
  textMatch({ code, conditions, vehicle }, evidencedIds = []) {
    const alternatives = [];
    if (code.length >= 3) alternatives.push({ 'search.codes': anyStartsWith(code) });
    if (conditions.length) alternatives.push({ $and: conditions });
    else if (vehicle) alternatives.push({ _id: { $in: evidencedIds } });
    return alternatives.length ? { $or: alternatives } : { _id: { $in: [] } };
  },

  search({ match, intent, boostIds = [], sort, skip, limit }) {
    const ids = boostIds.map((id) => new mongoose.Types.ObjectId(id));
    // Calculated for every match, so only when the order needs it.
    const computed = {
      ...('hasPrice' in sort && { hasPrice: { $ne: [{ $ifNull: ['$effectivePriceTetri', null] }, null] } }),
      ...('score' in sort && { score: scoreExpression(intent, ids) }),
    };
    return Product.aggregate([
      { $match: match },
      ...(Object.keys(computed).length ? [{ $addFields: computed }] : []),
      { $sort: sort },
      { $skip: skip },
      { $limit: limit },
      { $project: projection },
    ]);
  },

  count: (match) => Product.countDocuments(match),
};
