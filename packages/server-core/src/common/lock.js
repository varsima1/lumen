import { randomUUID } from 'node:crypto';
import { setTimeout as sleep } from 'node:timers/promises';
import { Schema } from 'mongoose';
import { AppError } from './errors.js';
import { defineModel } from './model.js';

export const Lock = defineModel(
  'Lock',
  new Schema({ _id: String, owner: String, expiresAt: { type: Date, index: { expires: 60 } } }),
);
const MAX_ATTEMPTS = 60;
const inFuture = (ms) => new Date(Date.now() + ms);

async function acquire(key, owner, leaseMs) {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    try {
      await Lock.findOneAndUpdate(
        { _id: key, expiresAt: { $lt: new Date() } },
        { owner, expiresAt: inFuture(leaseMs) },
        { upsert: true },
      );
      return;
    } catch (error) {
      // The upsert collides with the unexpired lock of somebody else.
      if (error.code !== 11000) throw error;
      await sleep(40 + Math.random() * 60);
    }
  }
  throw new AppError(503, 'busy_try_again');
}

/**
 * Cross-process mutual exclusion that also works on standalone MongoDB servers. The lease is renewed
 * while `work` runs and only its owner can renew or release it. `work` receives `assertHeld`, to be
 * called right before a write that must not happen after the lock was lost.
 */
export async function withLock(key, work, { leaseMs = 10_000 } = {}) {
  const owner = randomUUID();
  await acquire(key, owner, leaseMs);
  const renew = () => Lock.updateOne({ _id: key, owner }, { expiresAt: inFuture(leaseMs) });
  // A failed renewal is retried by the next tick and caught by `assertHeld`.
  const timer = setInterval(() => renew().catch(() => {}), leaseMs / 3).unref();
  const assertHeld = async () => {
    if (!(await renew()).matchedCount) throw new AppError(503, 'busy_try_again');
  };
  try {
    return await work({ assertHeld });
  } finally {
    clearInterval(timer);
    await Lock.deleteOne({ _id: key, owner });
  }
}
