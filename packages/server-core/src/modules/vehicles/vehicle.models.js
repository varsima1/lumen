import { DRIVETRAINS, POWERTRAINS, SPECIFICATION_TYPES, TRANSMISSIONS } from '@lumen/shared-contracts/enums';
import { Schema } from 'mongoose';
import { defineModel } from '../../common/model.js';
import { localized } from '../../common/localized.js';
import { sampleFlag, softDelete } from '../../common/plugins.js';

const { ObjectId } = Schema.Types;
const year = { type: Number, min: 1950, max: 2100 };
const vehicleName = { type: String, required: true, trim: true, maxlength: 120 };

function assertYearOrder() {
  if (this.yearTo && this.yearFrom && this.yearTo < this.yearFrom)
    this.invalidate('yearTo', 'invalid_year_range');
}

const makeSchema = new Schema(
  { name: { ...vehicleName, unique: true }, aliases: [String], order: { type: Number, default: 0 } },
  { timestamps: true },
);

const modelSchema = new Schema(
  { make: { type: ObjectId, ref: 'VehicleMake', required: true }, name: vehicleName, aliases: [String] },
  { timestamps: true },
);
modelSchema.index({ make: 1, name: 1 }, { unique: true });

const generationSchema = new Schema(
  {
    model: { type: ObjectId, ref: 'VehicleModel', required: true },
    name: vehicleName,
    code: { type: String, trim: true, maxlength: 40, default: '' },
    yearFrom: { ...year, required: true },
    yearTo: { ...year, default: null },
  },
  { timestamps: true },
);
generationSchema.index({ model: 1, yearFrom: 1, name: 1 }, { unique: true });
generationSchema.pre('validate', assertYearOrder);

const engineSchema = new Schema(
  {
    generation: { type: ObjectId, ref: 'VehicleGeneration', required: true },
    name: vehicleName,
    code: { type: String, trim: true, maxlength: 60, default: '' },
    fuel: { type: String, enum: POWERTRAINS, required: true },
    displacementCc: { type: Number, min: 0, max: 20000, default: null },
    powerKw: { type: Number, min: 0, max: 2000, default: null },
    yearFrom: { ...year, default: null },
    yearTo: { ...year, default: null },
    transmissions: [{ type: String, enum: TRANSMISSIONS }],
    drivetrains: [{ type: String, enum: DRIVETRAINS }],
  },
  { timestamps: true },
);
engineSchema.index({ generation: 1, name: 1, code: 1 }, { unique: true });
engineSchema.pre('validate', assertYearOrder);

const specificationSchema = new Schema(
  {
    engine: { type: ObjectId, ref: 'Engine', required: true, index: true },
    type: { type: String, enum: SPECIFICATION_TYPES, required: true },
    transmission: { type: String, enum: [...TRANSMISSIONS, ''], default: '' },
    value: localized({ required: true }),
    source: { type: String, trim: true, maxlength: 500, default: '' },
    verifiedAt: { type: Date, default: null },
    notes: { type: String, maxlength: 2000, default: '' },
  },
  { timestamps: true },
);
specificationSchema.pre('validate', function requireSource() {
  if (this.verifiedAt && !this.source) this.invalidate('source', 'source_required');
});

for (const schema of [makeSchema, modelSchema, generationSchema, engineSchema, specificationSchema])
  schema.plugin(sampleFlag);
for (const schema of [makeSchema, modelSchema, generationSchema, engineSchema]) schema.plugin(softDelete);

export const VehicleMake = defineModel('VehicleMake', makeSchema, { publicView: 'public_vehicle_makes' });
export const VehicleModel = defineModel('VehicleModel', modelSchema, { publicView: 'public_vehicle_models' });
export const VehicleGeneration = defineModel('VehicleGeneration', generationSchema, {
  publicView: 'public_vehicle_generations',
});
export const Engine = defineModel('Engine', engineSchema, { publicView: 'public_engines' });
export const VehicleSpecification = defineModel('VehicleSpecification', specificationSchema, {
  publicView: 'public_vehicle_specifications',
});
