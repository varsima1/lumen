import { BOOKING_STATUSES } from '@lumen/shared-contracts/enums';
import { Schema } from 'mongoose';
import { isCalendarDate } from '../../common/dates.js';
import { defineModel } from '../../common/model.js';
import { internalNote, vehicleSnapshot } from '../../common/snapshots.js';

/** Statuses that occupy a workshop bay. */
export const OCCUPYING = ['pending', 'confirmed'];
/** Lock both APIs hold while they change the bookings of one day. */
export const bookingLock = (date) => `booking:${date}`;

const bookingSchema = new Schema(
  {
    number: { type: String, required: true, unique: true },
    service: { type: Schema.Types.ObjectId, ref: 'Service', required: true },
    serviceName: { type: String, default: '' },
    date: { type: String, required: true, validate: { validator: isCalendarDate, message: 'invalid_date' } },
    startMinute: { type: Number, required: true, min: 0, max: 1440 },
    endMinute: { type: Number, required: true, min: 0, max: 1440 },
    vehicle: vehicleSnapshot,
    name: { type: String, required: true, trim: true, maxlength: 120 },
    phone: { type: String, required: true, trim: true, maxlength: 40 },
    message: { type: String, trim: true, maxlength: 2000, default: '' },
    lang: { type: String, default: 'ka' },
    status: { type: String, enum: BOOKING_STATUSES, default: 'pending' },
    notes: [internalNote],
    customer: { type: Schema.Types.ObjectId, ref: 'Customer', default: null },
  },
  { timestamps: true },
);
bookingSchema.index({ date: 1, status: 1, startMinute: 1 });
bookingSchema.index({ status: 1, createdAt: -1 });
bookingSchema.index({ createdAt: 1 });
bookingSchema.index({ customer: 1, date: -1 });

export const Booking = defineModel('Booking', bookingSchema);
