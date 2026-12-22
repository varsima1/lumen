/**
 * Moves customers and staff from the shared `users` collection into their own collections. Originals
 * are renamed and never deleted. Open sessions are not carried over: both applications use new
 * cookies, so everybody signs in once more.
 */
import mongoose from 'mongoose';
import { logger } from '@lumen/server-core/config/logger';

const REPLACED = ['users', 'sessions', 'passwordresets'];

const targetsFor = ({ kind, garage, role, notes, ...account }) => {
  if (kind === 'staff') return [{ collection: 'admins', document: { ...account, role, notes: notes ?? '' } }];
  if (kind !== 'customer') throw new Error(`The account ${account._id} has the unknown kind "${kind}".`);
  const { _id, createdAt, updatedAt } = account;
  return [
    { collection: 'customers', document: { ...account, garage: garage ?? [] } },
    ...(notes
      ? [{ collection: 'customer_notes', document: { _id, text: notes, createdAt, updatedAt } }]
      : []),
  ];
};

/** Inserts missing documents only, so an interrupted run can be repeated. */
const copy = (db, { collection, document: { _id, ...fields } }) =>
  db.collection(collection).updateOne({ _id }, { $setOnInsert: fields }, { upsert: true });

async function assertCopied(db, kind, collection) {
  const users = db.collection('users');
  const [result] = await users
    .aggregate([
      { $match: { kind } },
      { $lookup: { from: collection, localField: '_id', foreignField: '_id', as: 'copy' } },
      { $group: { _id: null, total: { $sum: 1 }, copied: { $sum: { $size: '$copy' } } } },
    ])
    .toArray();
  const { total, copied } = result ?? { total: 0, copied: 0 };
  if (total !== copied) throw new Error(`Only ${copied} of ${total} ${kind} accounts were copied.`);
  return total;
}

async function archive(db, name, existing) {
  if (!existing.has(name)) return;
  const target = existing.has(`archive_${name}`) ? `archive_${name}_${Date.now()}` : `archive_${name}`;
  await db.collection(name).rename(target);
}

export async function splitAccounts() {
  const { db } = mongoose.connection;
  const existing = new Set(
    (await db.listCollections({}, { nameOnly: true }).toArray()).map(({ name }) => name),
  );
  if (existing.has('users')) {
    for await (const user of db.collection('users').find())
      for (const target of targetsFor(user)) await copy(db, target);
    const customers = await assertCopied(db, 'customer', 'customers');
    const staff = await assertCopied(db, 'staff', 'admins');
    logger.info({ customers, staff }, 'Accounts were moved to separate collections');
  }
  for (const name of REPLACED) await archive(db, name, existing);
}
