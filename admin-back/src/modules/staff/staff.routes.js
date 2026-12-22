/** Access to individual staff accounts: sessions, two-factor authentication and reset links. */
import { Router } from 'express';
import { conflict, notFound } from '@lumen/server-core/common/errors';
import { LIVE } from '@lumen/server-core/common/plugins';
import { isObjectId } from '@lumen/server-core/common/validators';
import { recordSecurityEvent } from '../audit/audit.model.js';
import { requirePermission } from '../auth/auth.middleware.js';
import { createResetLink } from '../auth/auth.service.js';
import { clearMfa } from '../auth/mfa.service.js';
import { accounts, closeSessionOf, listSessions } from '../auth/session.service.js';
import { assertCanManage } from './privileges.js';
import { Admin } from './staff.models.js';

const read = requirePermission('users:read');
const write = requirePermission('users:write');

/** Loads `req.account`. Needs every privilege the account itself has, also to see its sessions. */
async function loadAccount(req, _res, next) {
  const { id } = req.params;
  const account = isObjectId(id) ? await Admin.findOne({ _id: id, ...LIVE }).lean() : null;
  if (!account) throw notFound();
  await assertCanManage(req.user, account);
  req.account = account;
  next();
}

/** The own password and second factor are changed under /auth, where they have to be entered first. */
function refuseOwnAccount(req, _res, next) {
  if (req.account._id.equals(req.user._id)) throw conflict('own_account');
  next();
}

export const staffRouter = Router();

staffRouter.get('/users/:id/sessions', read, loadAccount, async (req, res) =>
  res.json({ data: await listSessions(req.account._id, req.session) }),
);
staffRouter.delete('/users/:id/sessions', write, loadAccount, async (req, res) => {
  await accounts.revokeSessions(req.account._id);
  await recordSecurityEvent(req, 'sessions_revoked', req.account);
  res.status(204).end();
});
staffRouter.delete('/users/:id/sessions/:sessionId', write, loadAccount, async (req, res) => {
  await closeSessionOf(req.account._id, req.params.sessionId);
  await recordSecurityEvent(req, 'sessions_revoked', req.account);
  res.status(204).end();
});
staffRouter.post('/users/:id/reset-mfa', write, loadAccount, refuseOwnAccount, async (req, res) => {
  await clearMfa(req.account._id);
  await accounts.revokeSessions(req.account._id);
  await recordSecurityEvent(req, 'mfa_reset', req.account);
  res.status(204).end();
});
staffRouter.post('/staff/:id/reset-link', write, loadAccount, refuseOwnAccount, async (req, res) => {
  const link = await createResetLink(req.account);
  await recordSecurityEvent(req, 'reset_link_created', req.account);
  res.json({ data: { link } });
});
