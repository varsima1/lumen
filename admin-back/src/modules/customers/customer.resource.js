import { Schema } from 'mongoose';
import { compact } from '@lumen/server-core/common/objects';
import { defineModel } from '@lumen/server-core/common/model';
import { Customer } from '@lumen/server-core/modules/accounts/customer.model';
import {
  CustomerPasswordReset,
  CustomerSession,
} from '@lumen/server-core/modules/accounts/customerSession.models';
import { defineResource } from '../../common/resource.js';

/** Remarks for staff only. The database user of the public server cannot read this collection. */
export const CustomerNote = defineModel(
  'CustomerNote',
  new Schema(
    { _id: Schema.Types.ObjectId, text: { type: String, maxlength: 4000, default: '' } },
    { timestamps: true },
  ),
  { collection: 'customer_notes' },
);

const endAccess = ({ _id: account }) =>
  Promise.all([CustomerSession.deleteMany({ account }), CustomerPasswordReset.deleteMany({ account })]);

export const customerResource = defineResource({
  name: 'customers',
  model: Customer,
  permission: 'customers',
  search: ['name', 'email', 'phone'],
  filters: ['active'],
  noCreate: true,
  async decorate(docs) {
    const notes = await CustomerNote.find({ _id: { $in: docs.map(({ _id }) => _id) } }).lean();
    const byId = new Map(notes.map(({ _id, text }) => [String(_id), text]));
    return docs.map((doc) => ({ ...doc, notes: byId.get(String(doc._id)) ?? '' }));
  },
  prepare: ({ name, phone, active }) => compact({ name, phone, active }),
  async afterSave(doc, { input }) {
    if (input.notes !== undefined)
      await CustomerNote.updateOne(
        { _id: doc._id },
        { text: String(input.notes ?? '') },
        { upsert: true, runValidators: true },
      );
    if (!doc.active) await endAccess(doc);
  },
  beforeRemove: endAccess,
  afterDelete: ({ _id }) => CustomerNote.deleteOne({ _id }),
});
