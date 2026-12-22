import mongoose, { Schema } from 'mongoose';
import { withLock } from '@lumen/server-core/common/lock';
import { defineModel } from '@lumen/server-core/common/model';
import { logger } from '@lumen/server-core/config/logger';
import '../modules/admin/admin.routes.js'; // Registers every model before indexes are built.
import { announceChange } from '../common/publish.js';
import { installPhotographs } from '../seeds/installPhotographs.js';
import { installSystemData } from '../seeds/system.js';
import { splitAccounts } from './migrations/splitAccounts.js';
import { startDerivedData } from './migrations/startDerivedData.js';
import { reindexProducts } from '../modules/search/indexer.js';
import { ensurePublicViews } from './views.js';

/** Append new migrations at the end; an id is never reused or edited after release. */
const MIGRATIONS = [
  { id: '001-system-data', run: installSystemData },
  { id: '002-split-accounts', run: splitAccounts },
  { id: '003-derived-data', run: startDerivedData },
  { id: '004-photographs', run: installPhotographs },
  { id: '005-search-index', run: () => reindexProducts() },
];

const Migration = defineModel(
  'Migration',
  new Schema({ _id: String, appliedAt: { type: Date, default: Date.now } }),
);

async function createIndexes() {
  for (const model of Object.values(mongoose.models)) await model.createIndexes();
}

/** Brings any earlier database up to date. Safe to run repeatedly and from several processes. */
export async function migrate() {
  await withLock('migrations', async ({ assertHeld }) => {
    const applied = new Set(await Migration.distinct('_id'));
    for (const { id, run } of MIGRATIONS) {
      if (applied.has(id)) continue;
      await assertHeld();
      await run();
      await Migration.create({ _id: id });
      logger.info(`Applied migration ${id}`);
    }
    await createIndexes();
    await ensurePublicViews();
    await announceChange();
  });
}
