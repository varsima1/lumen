import { cachedByVisitor } from '@lumen/server-core/common/cache';
import { invalid } from '@lumen/server-core/common/errors';
import { LIVE } from '@lumen/server-core/common/plugins';
import { isObjectId } from '@lumen/server-core/common/validators';
import { escapeRegex } from '@lumen/server-core/common/text';
import {
  Engine,
  VehicleGeneration,
  VehicleMake,
  VehicleModel,
} from '@lumen/server-core/modules/vehicles/vehicle.models';

const LIMIT = 100;
const matching = (q, paths) => {
  const pattern = {
    $regex: escapeRegex(
      String(q ?? '')
        .trim()
        .slice(0, 60),
    ),
    $options: 'i',
  };
  return q ? { $or: paths.map((path) => ({ [path]: pattern })) } : {};
};
const requireId = (query, field) => {
  if (!isObjectId(query[field])) throw invalid({ [field]: 'required' });
  return query[field];
};

export const makes = ({ q }) =>
  cachedByVisitor(`makes:${String(q ?? '').slice(0, 60)}`, 60_000, () =>
    VehicleMake.find({ ...LIVE, ...matching(q, ['name', 'aliases']) })
      .select('name')
      .sort({ order: 1, name: 1 })
      .limit(LIMIT)
      .lean(),
  );
export const models = (query) =>
  VehicleModel.find({ ...LIVE, make: requireId(query, 'make'), ...matching(query.q, ['name', 'aliases']) })
    .select('name')
    .sort({ name: 1 })
    .limit(LIMIT)
    .lean();
export const generations = (query) =>
  VehicleGeneration.find({
    ...LIVE,
    model: requireId(query, 'model'),
    ...matching(query.q, ['name', 'code']),
  })
    .select('name code yearFrom yearTo isSample')
    .sort({ yearFrom: -1 })
    .limit(LIMIT)
    .lean();

export function engines(query) {
  const year = Number.parseInt(query.year, 10);
  const inYear = year
    ? {
        $and: [
          { $or: [{ yearFrom: null }, { yearFrom: { $lte: year } }] },
          { $or: [{ yearTo: null }, { yearTo: { $gte: year } }] },
        ],
      }
    : {};
  return Engine.find({
    ...LIVE,
    generation: requireId(query, 'generation'),
    ...inYear,
    ...matching(query.q, ['name', 'code']),
  })
    .select('name code fuel displacementCc powerKw transmissions drivetrains isSample')
    .sort({ fuel: 1, name: 1 })
    .limit(LIMIT)
    .lean();
}
