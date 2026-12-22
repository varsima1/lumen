/** Words known to spelling correction and completion: published products, vehicles and synonyms. */
import { PUBLISHED, LIVE } from '@lumen/server-core/common/plugins';
import { tokenize, trigrams } from '@lumen/server-core/common/text';
import { Product } from '@lumen/server-core/modules/products/product.model';
import { SearchSynonym, SearchTerm } from '@lumen/server-core/modules/search/search.models';
import { VehicleMake, VehicleModel } from '@lumen/server-core/modules/vehicles/vehicle.models';

const isUseful = (word) => word.length >= 3 && word.length <= 40;

async function currentWords() {
  const [productWords, makes, models, synonyms] = await Promise.all([
    Product.aggregate([
      { $match: PUBLISHED },
      { $unwind: '$search.tokens' },
      { $group: { _id: '$search.tokens', weight: { $sum: 1 } } },
    ]),
    VehicleMake.find(LIVE).select('name aliases').lean(),
    VehicleModel.find(LIVE).select('name aliases').lean(),
    SearchSynonym.find({ active: true }).select('terms').lean(),
  ]);
  const words = new Map(productWords.map(({ _id, weight }) => [_id, weight]));
  const phrases = [
    ...[...makes, ...models].map(({ name, aliases = [] }) => [name, ...aliases]),
    ...synonyms.map(({ terms }) => terms),
  ];
  for (const list of phrases)
    for (const word of tokenize(list.join(' '))) words.set(word, (words.get(word) ?? 0) + 1);
  return new Map([...words].filter(([word]) => isUseful(word)));
}

/** Brings the dictionary in line with the catalog and writes the differences only. */
export async function rebuildDictionary() {
  const [words, stored] = await Promise.all([currentWords(), SearchTerm.find().select('weight').lean()]);
  const known = new Map(stored.map(({ _id, weight }) => [_id, weight]));
  const changed = [...words].filter(([word, weight]) => known.get(word) !== weight);
  const unused = [...known.keys()].filter((word) => !words.has(word));
  if (changed.length)
    await SearchTerm.bulkWrite(
      changed.map(([word, weight]) => ({
        updateOne: { filter: { _id: word }, update: { weight, grams: trigrams(word) }, upsert: true },
      })),
      { ordered: false },
    );
  if (unused.length) await SearchTerm.deleteMany({ _id: { $in: unused } });
}
