/** Content revision: the admin API increments it, every process clears its caches when it changed. */
import { Schema } from 'mongoose';
import { logger } from '../config/logger.js';
import { clearCache } from './cache.js';
import { defineModel } from './model.js';

export const CONTENT_REVISION = 'content';
const CHECK_INTERVAL_MS = 1000;

export const Revision = defineModel(
  'Revision',
  new Schema({ _id: String, value: { type: Number, default: 0 } }),
  { publicView: 'revisions' },
);

let known;
let checkedAt = 0;
let pending = null;

async function check() {
  try {
    const revision = await Revision.findById(CONTENT_REVISION).lean();
    const value = revision?.value ?? 0;
    if (known !== undefined && value !== known) clearCache();
    known = value;
  } catch (error) {
    // Cached values still expire on their own.
    logger.warn({ err: error }, 'The content revision could not be read');
  } finally {
    checkedAt = Date.now();
    pending = null;
  }
}

/** Reads the revision at most once per second, no matter how many requests arrive. */
export async function syncCache() {
  if (Date.now() - checkedAt < CHECK_INTERVAL_MS) return;
  pending ??= check();
  await pending;
}

export async function keepCacheFresh(_req, _res, next) {
  await syncCache();
  next();
}
