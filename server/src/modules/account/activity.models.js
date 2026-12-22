/** What the public server can read back about submitted requests: views without personal data. */
import { Schema } from 'mongoose';
import { defineModel } from '@lumen/server-core/common/model';

const { ObjectId } = Schema.Types;

/** Occupied time per day, without names or phone numbers. */
export const BookingLoad = defineModel(
  'BookingLoad',
  new Schema({ date: String, startMinute: Number, endMinute: Number, status: String }),
  { publicView: 'booking_load' },
);

export const CustomerRequest = defineModel(
  'CustomerRequest',
  new Schema({
    customer: ObjectId,
    number: String,
    type: { type: String },
    status: String,
    estimatedTotalTetri: Number,
    createdAt: Date,
    items: [{ _id: false, name: Schema.Types.Mixed, quantity: Number }],
  }),
  { publicView: 'customer_requests' },
);

export const CustomerBooking = defineModel(
  'CustomerBooking',
  new Schema({
    customer: ObjectId,
    number: String,
    status: String,
    serviceName: String,
    date: String,
    startMinute: Number,
  }),
  { publicView: 'customer_bookings' },
);
