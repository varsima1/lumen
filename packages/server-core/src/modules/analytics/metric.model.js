import { Schema } from 'mongoose';
import { defineModel } from '../../common/model.js';
import { localNow } from '../bookings/schedule.js';

/** Daily counters per subject. No cookies, IP addresses or visitor identifiers are stored. */
const metricSchema = new Schema({
  metric: { type: String, required: true },
  subject: { type: String, required: true },
  day: { type: String, required: true },
  count: { type: Number, default: 0 },
  /** Part of `count` the admin API has already added to `Product.popularity`. */
  rolledUp: { type: Number },
});
metricSchema.index({ metric: 1, day: 1, subject: 1 }, { unique: true });

export const Metric = defineModel('Metric', metricSchema);

export const track = (metric, subject, amount = 1) =>
  Metric.updateOne(
    { metric, subject: String(subject), day: localNow().date },
    { $inc: { count: amount } },
    { upsert: true },
  );
