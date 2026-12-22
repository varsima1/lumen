/** Embedded values shared by inquiries and bookings. */
import { Schema } from 'mongoose';

export const internalNote = {
  text: { type: String, required: true, trim: true, maxlength: 2000 },
  author: String,
  createdAt: { type: Date, default: Date.now },
};

export const vehicleSnapshot = {
  label: { type: String, trim: true, maxlength: 200, default: '' },
  generation: { type: Schema.Types.ObjectId, ref: 'VehicleGeneration', default: null },
  engine: { type: Schema.Types.ObjectId, ref: 'Engine', default: null },
  year: { type: Number, default: null },
};
