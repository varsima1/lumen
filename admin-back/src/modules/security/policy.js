import { Schema } from 'mongoose';
import { cached } from '@lumen/server-core/common/cache';
import { conflict } from '@lumen/server-core/common/errors';
import { defineModel } from '@lumen/server-core/common/model';
import { announceChange } from '../../common/publish.js';
import { env } from '../../config/env.js';

const SecurityPolicy = defineModel(
  'SecurityPolicy',
  new Schema(
    {
      _id: { type: String, default: 'admin' },
      mfaRequired: { type: Boolean, default: false },
      sessionHours: { type: Number, default: 12 },
      idleMinutes: { type: Number, default: 120 },
      auditRetentionDays: { type: Number, default: 365 },
    },
    { timestamps: true },
  ),
  { collection: 'security_policies' },
);

/** Rules for staff sessions. The environment can demand two-factor authentication on its own. */
export const securityPolicy = () =>
  cached('security-policy', 30_000, async () => {
    const { mfaRequired, sessionHours, idleMinutes, auditRetentionDays } =
      (await SecurityPolicy.findById('admin')) ?? new SecurityPolicy();
    return {
      mfaRequired: mfaRequired || env.REQUIRE_ADMIN_MFA,
      mfaEnforcedByEnvironment: env.REQUIRE_ADMIN_MFA,
      sessionHours,
      idleMinutes,
      auditRetentionDays,
    };
  });

export async function updateSecurityPolicy(changes) {
  if (env.REQUIRE_ADMIN_MFA && !changes.mfaRequired) throw conflict('mfa_mandatory');
  await SecurityPolicy.updateOne({ _id: 'admin' }, changes, { upsert: true, runValidators: true });
  await announceChange();
  return securityPolicy();
}
