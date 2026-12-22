import { DRIVETRAINS, POWERTRAINS, TRANSMISSIONS } from '@lumen/shared-contracts/enums';
import { compact } from '@lumen/server-core/common/objects';
import { LIVE } from '@lumen/server-core/common/plugins';
import {
  Engine,
  VehicleGeneration,
  VehicleMake,
  VehicleModel,
} from '@lumen/server-core/modules/vehicles/vehicle.models';
import { engineResource } from '../../vehicles/vehicle.resources.js';
import { enumCell, enumListCell, numberCell, requireCell, RowError } from '../values.js';

/** Finds a record or, outside dry runs, creates it. Returns null when it would be created. */
async function ensure(Model, column, filter, data, dryRun) {
  const existing = await Model.findOne(filter);
  if (existing?.deletedAt) throw new RowError('archived', column, existing.name);
  if (existing) return existing;
  const doc = new Model({ ...filter, ...data });
  await doc.validate();
  return dryRun ? null : doc.save();
}

export const vehicles = {
  area: 'vehicles',
  resource: engineResource,
  required: ['make', 'model', 'generation', 'year_from', 'engine', 'fuel'],
  columns: [
    'make',
    'model',
    'generation',
    'generation_code',
    'year_from',
    'year_to',
    'engine',
    'engine_code',
    'fuel',
    'displacement_cc',
    'power_kw',
    'transmissions',
    'drivetrains',
  ],
  key: (row) =>
    [row.make, row.model, row.generation, row.year_from, row.engine, row.engine_code].join('|').toLowerCase(),
  async find(row, { dryRun }) {
    for (const column of vehicles.required) requireCell(row, column);
    const [yearFrom, yearTo] = ['year_from', 'year_to'].map((column) =>
      numberCell(row, column, { integer: true }),
    );
    const make = await ensure(VehicleMake, 'make', { name: row.make }, {}, dryRun);
    const model =
      make && (await ensure(VehicleModel, 'model', { make: make._id, name: row.model }, {}, dryRun));
    row.generationDoc =
      model &&
      (await ensure(
        VehicleGeneration,
        'generation',
        { model: model._id, name: row.generation, yearFrom },
        { code: row.generation_code, yearTo: yearTo ?? null },
        dryRun,
      ));
    return (
      row.generationDoc &&
      Engine.findOne({ generation: row.generationDoc._id, name: row.engine, code: row.engine_code ?? '' })
    );
  },
  build: (row, doc) =>
    compact({
      // During a dry run a new generation has no id yet; a placeholder keeps validation meaningful.
      generation: row.generationDoc?._id ?? doc?.generation ?? '000000000000000000000000',
      name: row.engine,
      code: row.engine_code || undefined,
      fuel: enumCell(row, 'fuel', POWERTRAINS),
      displacementCc: numberCell(row, 'displacement_cc'),
      powerKw: numberCell(row, 'power_kw'),
      transmissions: enumListCell(row, 'transmissions', TRANSMISSIONS),
      drivetrains: enumListCell(row, 'drivetrains', DRIVETRAINS),
    }),
  async *rows() {
    const path = { path: 'generation', populate: { path: 'model', populate: 'make' } };
    for await (const engine of Engine.find(LIVE).populate(path).lean().cursor()) {
      const { generation } = engine;
      yield {
        make: generation.model.make.name,
        model: generation.model.name,
        generation: generation.name,
        generation_code: generation.code,
        year_from: generation.yearFrom,
        year_to: generation.yearTo ?? '',
        engine: engine.name,
        engine_code: engine.code,
        fuel: engine.fuel,
        displacement_cc: engine.displacementCc ?? '',
        power_kw: engine.powerKw ?? '',
        transmissions: engine.transmissions.join('; '),
        drivetrains: engine.drivetrains.join('; '),
      };
    }
  },
};
