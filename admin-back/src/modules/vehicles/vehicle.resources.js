import { defineResource } from '../../common/resource.js';
import { Compatibility } from '@lumen/server-core/modules/compatibility/compatibility.model';
import {
  Engine,
  VehicleGeneration,
  VehicleMake,
  VehicleModel,
  VehicleSpecification,
} from '@lumen/server-core/modules/vehicles/vehicle.models';

const GENERATION_PATH = {
  path: 'generation',
  select: 'name code yearFrom yearTo model',
  populate: { path: 'model', select: 'name make', populate: { path: 'make', select: 'name' } },
};
const base = { permission: 'vehicles', sort: { name: 1 } };

export const makeResource = defineResource({
  ...base,
  name: 'vehicle-makes',
  model: VehicleMake,
  search: ['name', 'aliases'],
  sort: { order: 1, name: 1 },
  references: [
    { model: VehicleModel, path: 'make', name: 'models' },
    { model: Compatibility, path: 'make', name: 'compatibility' },
  ],
});

export const modelResource = defineResource({
  ...base,
  name: 'vehicle-models',
  model: VehicleModel,
  search: ['name', 'aliases'],
  filters: ['make'],
  populate: [{ path: 'make', select: 'name' }],
  requires: [{ model: VehicleMake, path: 'make' }],
  references: [{ model: VehicleGeneration, path: 'model', name: 'generations' }],
});

export const generationResource = defineResource({
  ...base,
  name: 'vehicle-generations',
  model: VehicleGeneration,
  search: ['name', 'code'],
  filters: ['model'],
  sort: { yearFrom: -1 },
  populate: [{ path: 'model', select: 'name make', populate: { path: 'make', select: 'name' } }],
  requires: [{ model: VehicleModel, path: 'model' }],
  references: [
    { model: Engine, path: 'generation', name: 'engines' },
    { model: Compatibility, path: 'generation', name: 'compatibility' },
  ],
});

export const engineResource = defineResource({
  ...base,
  name: 'vehicle-engines',
  model: Engine,
  search: ['name', 'code'],
  filters: ['generation', 'fuel'],
  populate: [GENERATION_PATH],
  requires: [{ model: VehicleGeneration, path: 'generation' }],
  references: [
    { model: Compatibility, path: 'engine', name: 'compatibility' },
    { model: VehicleSpecification, path: 'engine', name: 'specifications' },
  ],
});

export const specificationResource = defineResource({
  name: 'vehicle-specifications',
  model: VehicleSpecification,
  permission: 'vehicles',
  search: ['value.ka', 'value.en', 'value.ru', 'source'],
  filters: ['engine', 'type'],
  populate: [{ path: 'engine', select: 'name code generation', populate: GENERATION_PATH }],
  label: (doc) => `${doc.type}: ${doc.value?.en || doc.value?.ka}`,
});
