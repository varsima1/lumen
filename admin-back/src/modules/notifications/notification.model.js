import { Schema } from 'mongoose';
import { defineModel } from '@lumen/server-core/common/model';

const notificationSchema = new Schema(
  {
    type: {
      type: String,
      enum: [
        'inquiry_new',
        'booking_new',
        'booking_status',
        'import_failed',
        'low_stock',
        'missing_translations',
      ],
      required: true,
    },
    permission: { type: String, required: true },
    params: { type: Schema.Types.Mixed, default: {} },
    link: String,
    /** Identifies the event, so that repeated jobs and several processes notify once. */
    sourceKey: String,
    readBy: [{ type: Schema.Types.ObjectId, ref: 'Admin' }],
    /** Delivery of the accompanying e-mail; absent when none is sent. */
    mail: {
      type: new Schema({ status: String, attempts: Number, nextAttemptAt: Date }, { _id: false }),
      default: undefined,
    },
    createdAt: { type: Date, default: Date.now, index: { expires: '90d' } },
  },
  { minimize: false },
);
notificationSchema.index(
  { sourceKey: 1 },
  { unique: true, partialFilterExpression: { sourceKey: { $type: 'string' } } },
);
notificationSchema.index({ 'mail.status': 1, 'mail.nextAttemptAt': 1 }, { sparse: true });

export const Notification = defineModel('Notification', notificationSchema);
