import { Schema } from 'mongoose';
import { defineModel } from './model.js';

const Counter = defineModel('Counter', new Schema({ _id: String, value: { type: Number, default: 0 } }));

/** Human-readable sequential reference such as `INQ-2026-00042`. */
export async function nextNumber(prefix) {
  const year = new Date().getFullYear();
  const { value } = await Counter.findOneAndUpdate(
    { _id: `${prefix}-${year}` },
    { $inc: { value: 1 } },
    { upsert: true, returnDocument: 'after' },
  );
  return `${prefix}-${year}-${String(value).padStart(5, '0')}`;
}
