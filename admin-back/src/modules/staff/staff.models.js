import { Schema } from 'mongoose';
import { localized } from '@lumen/server-core/common/localized';
import { defineModel } from '@lumen/server-core/common/model';
import { softDelete } from '@lumen/server-core/common/plugins';
import { accountFields } from '@lumen/server-core/modules/accounts/account.fields';
import { passwordResetSchema, sessionSchema } from '@lumen/server-core/modules/accounts/session.schemas';

export const Role = defineModel(
  'Role',
  new Schema(
    {
      key: { type: String, required: true, unique: true, match: /^[a-z_]{3,40}$/ },
      name: localized({ required: true }),
      permissions: [String],
      system: { type: Boolean, default: false },
    },
    { timestamps: true },
  ),
);

const secret = { type: String, select: false };
const adminSchema = new Schema(
  {
    ...accountFields(),
    role: { type: Schema.Types.ObjectId, ref: 'Role', required: true },
    notes: { type: String, maxlength: 4000, default: '' },
    mfa: {
      enabled: { type: Boolean, default: false },
      secret,
      /** Waits for the first valid code before it replaces `secret`. */
      pendingSecret: secret,
      recoveryCodes: { type: [String], select: false },
      /** Time step of the last accepted code, so that no code works twice. */
      lastStep: { type: Number, default: 0 },
    },
  },
  { timestamps: true },
);
adminSchema.plugin(softDelete);
export const Admin = defineModel('Admin', adminSchema, { collection: 'admins' });

export const AdminSession = defineModel(
  'AdminSession',
  sessionSchema('Admin', {
    ip: String,
    lastSeenAt: { type: Date, default: Date.now },
    mfaVerifiedAt: { type: Date, default: null },
    mfaFailures: { type: Number, default: 0 },
  }),
  { collection: 'admin_sessions' },
);
export const AdminPasswordReset = defineModel('AdminPasswordReset', passwordResetSchema('Admin'), {
  collection: 'admin_password_resets',
});
