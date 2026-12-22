/** Makes, models and generations with the words they are found by, kept in memory. */
import { cached } from '@lumen/server-core/common/cache';
import { LIVE } from '@lumen/server-core/common/plugins';
import {
  VehicleGeneration,
  VehicleMake,
  VehicleModel,
} from '@lumen/server-core/modules/vehicles/vehicle.models';
import { knownSpellings } from './makeNames.js';
import { wordsOf } from './spelling.js';

const byId = (docs) => new Map(docs.map((doc) => [String(doc._id), doc]));

async function loadIndex() {
  const [makes, models, generations] = await Promise.all([
    VehicleMake.find(LIVE).select('name aliases').lean(),
    VehicleModel.find(LIVE).select('name aliases make').lean(),
    VehicleGeneration.find(LIVE).select('name code yearFrom yearTo isSample model').lean(),
  ]);
  const indexed = (docs, wordsFor) => byId(docs.map((doc) => ({ ...doc, words: wordsFor(doc) })));
  const makeOf = indexed(makes, ({ name, aliases = [] }) =>
    wordsOf(name, ...aliases, ...knownSpellings(name)),
  );
  const modelOf = indexed(models, ({ name, aliases = [] }) => wordsOf(name, ...aliases));
  return generations.flatMap((generation) => {
    const model = modelOf.get(String(generation.model));
    const make = makeOf.get(String(model?.make));
    return make ? [{ make, model, generation, words: wordsOf(generation.name, generation.code) }] : [];
  });
}

export const vehicleIndex = () => cached('vehicle-index', 300_000, loadIndex);
