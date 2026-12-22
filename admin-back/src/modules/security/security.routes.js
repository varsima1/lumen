import { Router } from 'express';
import { z } from 'zod';
import { validateBody } from '@lumen/server-core/middleware/validate';
import { recordSecurityEvent, securityEvents } from '../audit/audit.model.js';
import { requirePermission } from '../auth/auth.middleware.js';
import { securityPolicy, updateSecurityPolicy } from './policy.js';

const policySchema = z.object({
  mfaRequired: z.boolean(),
  sessionHours: z.number().int().min(1).max(168),
  idleMinutes: z.number().int().min(5).max(1440),
  auditRetentionDays: z.number().int().min(30).max(3650).optional(),
});

export const securityRouter = Router();
const read = requirePermission('users:read');

securityRouter.get('/', read, async (_req, res) => res.json({ data: await securityPolicy() }));
securityRouter.put('/', requirePermission('users:write'), validateBody(policySchema), async (req, res) => {
  const previous = await securityPolicy();
  const policy = await updateSecurityPolicy(req.body);
  const changes = Object.keys(req.body).filter((key) => policy[key] !== previous[key]);
  await recordSecurityEvent(req, 'policy_updated', null, { changes });
  res.json({ data: policy });
});
securityRouter.get('/events', read, async (req, res) => res.json(await securityEvents(req.query)));
