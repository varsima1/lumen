import { Schema } from 'mongoose';
import { defineModel } from '../../common/model.js';
import { softDelete } from '../../common/plugins.js';
import { accountFields } from './account.fields.js';

const garageVehicle = new Schema(
  {
    clientId: { type: String, required: true, maxlength: 60 },
    engine: { type: Schema.Types.ObjectId, ref: 'Engine' },
    generation: { type: Schema.Types.ObjectId, ref: 'VehicleGeneration', required: true },
    year: { type: Number, min: 1950, max: 2100 },
    transmission: { type: String, maxlength: 40 },
    drivetrain: { type: String, maxlength: 40 },
    nickname: { type: String, trim: true, maxlength: 60 },
    label: { type: String, maxlength: 160 },
  },
  { _id: false },
);

/** Staff remarks about a customer are not stored here: the public server can read this collection. */
const customerSchema = new Schema(
  { ...accountFields(), garage: { type: [garageVehicle], default: [] } },
  { timestamps: true },
);
customerSchema.plugin(softDelete);

export const Customer = defineModel('Customer', customerSchema, { collection: 'customers' });
