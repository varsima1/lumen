import {
  COMPATIBILITY_STATUSES,
  DRIVETRAINS,
  SOURCE_TYPES,
  TRANSMISSIONS,
} from '@lumen/shared-contracts/enums';
import { Schema } from 'mongoose';
import { defineModel } from '../../common/model.js';
import { localized } from '../../common/localized.js';
import { sampleFlag } from '../../common/plugins.js';

const { ObjectId } = Schema.Types;
const compatibilitySchema = new Schema(
  {
    product: { type: ObjectId, ref: 'Product', required: true },
    make: { type: ObjectId, ref: 'VehicleMake', required: true },
    model: { type: ObjectId, ref: 'VehicleModel', required: true },
    generation: { type: ObjectId, ref: 'VehicleGeneration', required: true },
    engine: { type: ObjectId, ref: 'Engine', default: null },
    /** Explicit statement that the evidence covers every engine of the generation. */
    allEngines: { type: Boolean, default: false },
    yearFrom: { type: Number, default: null },
    yearTo: { type: Number, default: null },
    transmissions: [{ type: String, enum: TRANSMISSIONS }],
    drivetrains: [{ type: String, enum: DRIVETRAINS }],
    status: { type: String, enum: COMPATIBILITY_STATUSES, default: 'unverified' },
    sourceType: { type: String, enum: SOURCE_TYPES, default: 'oem_specification' },
    sourceReference: { type: String, trim: true, maxlength: 500, default: '' },
    verifiedAt: { type: Date, default: null },
    verifiedBy: { type: ObjectId, ref: 'Admin', default: null },
    publicNote: localized(),
    adminNotes: { type: String, maxlength: 4000, default: '' },
  },
  { timestamps: true },
);
compatibilitySchema.plugin(sampleFlag);
compatibilitySchema.index({ generation: 1, engine: 1, status: 1, product: 1 });
compatibilitySchema.index({ product: 1, generation: 1, engine: 1, yearFrom: 1 }, { unique: true });

compatibilitySchema.pre('validate', function requireEvidence() {
  if (!this.engine && !this.allEngines) this.invalidate('engine', 'engine_or_all_engines_required');
  if (this.engine) this.allEngines = false;
  if (this.yearFrom && this.yearTo && this.yearTo < this.yearFrom)
    this.invalidate('yearTo', 'invalid_year_range');
  if (this.status === 'verified' || this.status === 'incompatible') {
    if (!this.sourceReference) this.invalidate('sourceReference', 'source_required');
    if (!this.verifiedAt) this.invalidate('verifiedAt', 'required');
  }
});

export const Compatibility = defineModel('Compatibility', compatibilitySchema, {
  publicView: 'public_compatibilities',
});
