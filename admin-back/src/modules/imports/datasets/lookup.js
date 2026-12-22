import { escapeRegex, slugify } from '@lumen/server-core/common/text';
import { bySlug, LIVE } from '@lumen/server-core/common/plugins';
import { Brand } from '@lumen/server-core/modules/brands/brand.model';
import { Category } from '@lumen/server-core/modules/categories/category.model';
import {
  Engine,
  VehicleGeneration,
  VehicleMake,
  VehicleModel,
} from '@lumen/server-core/modules/vehicles/vehicle.models';
import { RowError } from '../values.js';

const exactly = (value) => ({ $regex: `^${escapeRegex(value)}$`, $options: 'i' });

/** Finds a record that is not archived. */
export async function lookup(Model, filter, column, value) {
  const doc = await Model.findOne({ ...LIVE, ...filter }).lean();
  if (!doc) throw new RowError('not_found', column, value);
  return doc;
}

/** Finds the vehicle named by the columns make, model, generation, engine and engine_code. */
export async function vehicleByNames(row) {
  const make = await lookup(VehicleMake, { name: exactly(row.make) }, 'make', row.make);
  const model = await lookup(VehicleModel, { make: make._id, name: exactly(row.model) }, 'model', row.model);
  const generation = await lookup(
    VehicleGeneration,
    { model: model._id, $or: [{ name: exactly(row.generation) }, { code: exactly(row.generation) }] },
    'generation',
    row.generation,
  );
  const engineFilter = {
    generation: generation._id,
    name: exactly(row.engine ?? ''),
    ...(row.engine_code && { code: exactly(row.engine_code) }),
  };
  const engine = row.engine ? await lookup(Engine, engineFilter, 'engine', row.engine) : null;
  return { generation, engine };
}

export const brandByRef = (value) =>
  lookup(Brand, { $or: [{ slug: slugify(value) }, { name: value }] }, 'brand', value);
export const categoryByRef = (value, column = 'category') => lookup(Category, bySlug(value), column, value);
