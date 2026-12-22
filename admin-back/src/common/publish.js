import { clearCache } from '@lumen/server-core/common/cache';
import { CONTENT_REVISION, Revision } from '@lumen/server-core/common/revision';

/** Tells every process that content changed; the public server reacts within a second. */
export async function announceChange() {
  clearCache();
  await Revision.updateOne({ _id: CONTENT_REVISION }, { $inc: { value: 1 } }, { upsert: true });
}

/** Also announces after a failure, because part of the work may already be stored. */
export async function publishing(work) {
  try {
    return await work();
  } finally {
    await announceChange();
  }
}
