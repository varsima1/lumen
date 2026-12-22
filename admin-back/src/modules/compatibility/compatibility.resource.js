import { invalid } from '@lumen/server-core/common/errors';
import { LIVE } from '@lumen/server-core/common/plugins';
import { defineResource } from '../../common/resource.js';
import { Engine, VehicleGeneration } from '@lumen/server-core/modules/vehicles/vehicle.models';
import { Compatibility } from '@lumen/server-core/modules/compatibility/compatibility.model';

/** Derives make and model from the chosen generation so the record can never contradict itself. */
export async function resolveVehiclePath({ generation, engine }) {
  const engineDoc = engine ? await Engine.findOne({ _id: engine, ...LIVE }).lean() : null;
  if (engine && !engineDoc) throw invalid({ engine: 'invalid' });
  if (engineDoc && generation && !engineDoc.generation.equals(generation))
    throw invalid({ engine: 'engine_not_in_generation' });
  const generationDoc = await VehicleGeneration.findOne({ _id: engineDoc?.generation ?? generation, ...LIVE })
    .populate('model')
    .lean();
  if (!generationDoc?.model) throw invalid({ generation: 'required' });
  return {
    generation: generationDoc._id,
    model: generationDoc.model._id,
    make: generationDoc.model.make,
    engine: engineDoc?._id ?? null,
  };
}

export const compatibilityResource = defineResource({
  name: 'compatibility',
  model: Compatibility,
  permission: 'vehicles',
  search: ['sourceReference', 'adminNotes'],
  filters: ['product', 'make', 'model', 'generation', 'engine', 'status', 'sourceType', 'isSample'],
  bulkFields: ['status'],
  readOnly: ['make', 'model', 'verifiedBy'],
  populate: [
    { path: 'product', select: 'name sku' },
    { path: 'make', select: 'name' },
    { path: 'model', select: 'name' },
    { path: 'generation', select: 'name code yearFrom yearTo' },
    { path: 'engine', select: 'name code fuel' },
    { path: 'verifiedBy', select: 'name' },
  ],
  label: (doc) => `${doc.product} / ${doc.generation}`,
  async prepare(data, { doc, user }) {
    const generation = data.generation ?? doc.generation;
    const engine = 'engine' in data ? data.engine || null : doc.engine;
    const result = { ...data, ...(await resolveVehiclePath({ generation, engine })) };
    if (data.status && data.status !== doc.status) result.verifiedBy = user?._id ?? null;
    return result;
  },
});
