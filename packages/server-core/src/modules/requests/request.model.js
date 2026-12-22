import { REQUEST_STATUSES, REQUEST_TYPES } from '@lumen/shared-contracts/enums';
import { Schema } from 'mongoose';
import { defineModel } from '../../common/model.js';
import { localized } from '../../common/localized.js';
import { internalNote, vehicleSnapshot } from '../../common/snapshots.js';

const requestSchema = new Schema(
  {
    number: { type: String, required: true, unique: true },
    type: { type: String, enum: REQUEST_TYPES, default: 'inquiry' },
    status: { type: String, enum: REQUEST_STATUSES, default: 'new' },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    phone: { type: String, required: true, trim: true, maxlength: 40 },
    email: { type: String, trim: true, maxlength: 254, default: '' },
    message: { type: String, trim: true, maxlength: 3000, default: '' },
    vehicle: vehicleSnapshot,
    /** Names and prices are copied so the request stays accurate when the catalog changes. */
    items: [
      {
        _id: false,
        product: { type: Schema.Types.ObjectId, ref: 'Product' },
        variant: { type: Schema.Types.ObjectId, default: null },
        name: localized(),
        variantName: localized(),
        sku: String,
        quantity: { type: Number, min: 1, max: 999, required: true },
        unitPriceTetri: { type: Number, default: null },
      },
    ],
    estimatedTotalTetri: { type: Number, default: 0 },
    lang: { type: String, default: 'ka' },
    notes: [internalNote],
    customer: { type: Schema.Types.ObjectId, ref: 'Customer', default: null, index: true },
  },
  { timestamps: true },
);
requestSchema.index({ status: 1, createdAt: -1 });
requestSchema.index({ createdAt: 1 });

export const Request = defineModel('Request', requestSchema);
