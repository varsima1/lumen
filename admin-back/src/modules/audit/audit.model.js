import { Schema } from 'mongoose';
import { defineModel } from '@lumen/server-core/common/model';
import { paginated, parsePagination } from '@lumen/server-core/common/pagination';

const auditSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'Admin', index: true },
    userName: String,
    action: { type: String, required: true },
    resource: { type: String, required: true, index: true },
    targetId: String,
    label: String,
    changes: [String],
    ip: String,
    userAgent: String,
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
auditSchema.index({ createdAt: -1 });
auditSchema.index({ resource: 1, action: 1, label: 1, createdAt: -1 });

export const AuditLog = defineModel('AuditLog', auditSchema);

export const recordAudit = (user, entry) =>
  AuditLog.create({ user: user?._id, userName: user?.name ?? 'system', ...entry });

export const SECURITY = 'security';
const DAY_MS = 86_400_000;

/**
 * Sign-ins, password, session and two-factor changes. `target` is the affected account; `actor` is the
 * signed-in user unless given, and null for somebody who has not signed in.
 */
export const recordSecurityEvent = (req, action, target, { actor = req.user, ...extra } = {}) =>
  recordAudit(actor ?? { name: '' }, {
    action,
    resource: SECURITY,
    targetId: target?._id && String(target._id),
    label: target?.email,
    ip: req.ip,
    userAgent: req.get('user-agent')?.slice(0, 300),
    ...extra,
  });

export async function securityEvents(query) {
  const page = parsePagination(query, { defaultLimit: 100, maxLimit: 200 });
  const filter = {
    resource: SECURITY,
    ...(query.action && { action: String(query.action) }),
    ...(query.account && { targetId: String(query.account) }),
  };
  const [events, total] = await Promise.all([
    AuditLog.find(filter).sort({ createdAt: -1 }).skip(page.skip).limit(page.limit).lean(),
    AuditLog.countDocuments(filter),
  ]);
  return paginated(events, total, page);
}

export const hasSignedInFrom = async (email, ip) =>
  Boolean(await AuditLog.exists({ resource: SECURITY, action: 'login', label: email.toLowerCase(), ip }));

export const deleteAuditBefore = (days) =>
  AuditLog.deleteMany({ createdAt: { $lt: new Date(Date.now() - days * DAY_MS) } });
