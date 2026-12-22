import { Schema } from 'mongoose';
import { defineModel } from '@lumen/server-core/common/model';

export const IMPORT_MODES = ['upsert', 'create', 'update'];

const jobSchema = new Schema(
  {
    dataset: { type: String, required: true },
    filename: String,
    status: {
      type: String,
      enum: ['parsing', 'ready', 'queued', 'running', 'completed', 'failed'],
      default: 'parsing',
      index: true,
    },
    headers: [String],
    mapping: { type: Map, of: String, default: {} },
    /** Empty until somebody chooses what happens to records that already exist. */
    mode: { type: String, enum: IMPORT_MODES },
    dryRun: { type: Boolean, default: true },
    /** `previewKey` of the last finished check; a real import must match it. */
    previewed: { type: String, default: null },
    total: { type: Number, default: 0 },
    processed: { type: Number, default: 0 },
    counts: {
      created: { type: Number, default: 0 },
      updated: { type: Number, default: 0 },
      skipped: { type: Number, default: 0 },
      failed: { type: Number, default: 0 },
    },
    rowErrors: [{ _id: false, row: Number, column: String, code: String, value: String }],
    failure: String,
    user: { type: Schema.Types.ObjectId, ref: 'Admin' },
    finishedAt: Date,
  },
  { timestamps: true },
);
jobSchema.index({ createdAt: 1 }, { expireAfterSeconds: 90 * 86_400 });

const rowSchema = new Schema({
  job: { type: Schema.Types.ObjectId, required: true },
  index: { type: Number, required: true },
  cells: [String],
  createdAt: { type: Date, default: Date.now, expires: '7d' },
});
rowSchema.index({ job: 1, index: 1 }, { unique: true });

/** Identifies the choices a check was made with. */
export const previewKey = ({ mapping, mode }) => {
  const entries = mapping instanceof Map ? [...mapping] : Object.entries(mapping);
  return JSON.stringify([mode, entries.sort(([a], [b]) => (a < b ? -1 : 1))]);
};

export const ImportJob = defineModel('ImportJob', jobSchema);
export const ImportRow = defineModel('ImportRow', rowSchema);
