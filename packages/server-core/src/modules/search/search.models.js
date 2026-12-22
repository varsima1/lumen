import { Schema } from 'mongoose';
import { defineModel } from '../../common/model.js';

/** Dictionary for spelling correction and completion, derived from published records. */
export const SearchTerm = defineModel(
  'SearchTerm',
  new Schema({
    _id: String,
    grams: { type: [String], index: true },
    weight: { type: Number, default: 1 },
  }),
  { publicView: 'public_search_terms' },
);

export const SearchSynonym = defineModel(
  'SearchSynonym',
  new Schema(
    {
      terms: {
        type: [{ type: String, trim: true, lowercase: true, maxlength: 60 }],
        validate: { validator: (list) => list.length >= 2, message: 'too_short' },
      },
      active: { type: Boolean, default: true },
    },
    { timestamps: true },
  ),
  { publicView: 'public_search_synonyms' },
);

/** Aggregated counters only: no visitor identifiers are stored. */
const searchQuerySchema = new Schema({
  query: { type: String, required: true, maxlength: 120 },
  day: { type: String, required: true },
  lang: String,
  count: { type: Number, default: 0 },
  results: { type: Number, default: 0 },
  updatedAt: { type: Date, default: Date.now, index: { expires: '180d' } },
});
searchQuerySchema.index({ query: 1, day: 1 }, { unique: true });
searchQuerySchema.index({ day: 1, results: 1 });
export const SearchQuery = defineModel('SearchQuery', searchQuerySchema);
