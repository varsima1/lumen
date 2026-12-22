/** Starting points for data the previous version maintained inside each request. */
import mongoose from 'mongoose';
import { startNotifyingFrom } from '../../jobs/newRequests.js';
import { rebuildDictionary } from '../../modules/search/dictionary.js';

export async function startDerivedData() {
  const { db } = mongoose.connection;
  // These counts are already part of the popularity of the products.
  await db
    .collection('metrics')
    .updateMany({ rolledUp: { $exists: false } }, [{ $set: { rolledUp: '$count' } }]);
  // Staff was already notified about everything stored so far.
  await startNotifyingFrom(new Date());
  // The panel moved from the path /admin to an address of its own.
  await db
    .collection('notifications')
    .updateMany({ link: /^\/admin\// }, [
      { $set: { link: { $replaceOne: { input: '$link', find: '/admin', replacement: '' } } } },
    ]);
  await rebuildDictionary();
}
