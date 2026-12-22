import { Router } from 'express';
import { z } from 'zod';
import { requiredText } from '@lumen/server-core/common/validators';
import { validateBody } from '@lumen/server-core/middleware/validate';
import { recordSecurityEvent } from '../audit/audit.model.js';
import { requireStaff } from './auth.middleware.js';
import * as mfa from './mfa.service.js';
import { accounts, countCodeFailure, promoteSession, setSessionCookie } from './session.service.js';
import { describeSession } from './session.view.js';
import { throttled } from './throttle.js';

const code = requiredText(20);
const confirmation = validateBody(z.object({ password: requiredText(200), code }));
const verification = z.union([z.object({ code }), z.object({ recoveryCode: requiredText(40) })]);

/** Password and code of the signed-in user, before a change of the second factor itself. */
const confirmIdentity = (req) =>
  throttled(req, 'code', req.user.email, async () => {
    await accounts.verifyOwnPassword(req.user._id, req.body.password);
    await mfa.requireCode(req.user, req.body.code);
  });

async function verify(req) {
  try {
    await throttled(req, 'code', req.user.email, () => mfa.verify(req.user, req.body));
  } catch (error) {
    if (error.status !== 422) throw error;
    await recordSecurityEvent(req, 'mfa_failed', req.user);
    await countCodeFailure(req.session);
    throw error;
  }
}

/** Mounted behind `requireUser`. Setup and verification must work before the second factor is done. */
export const mfaRouter = Router();

mfaRouter.post('/setup', async (req, res) => res.json({ data: await mfa.beginSetup(req.user) }));
mfaRouter.post('/enable', validateBody(z.object({ code })), async (req, res) => {
  const recoveryCodes = await mfa.enable(req.user, req.body.code);
  await recordSecurityEvent(req, 'mfa_enabled', req.user);
  // Sessions opened with the password alone must not outlive the change.
  await accounts.revokeSessions(req.user._id, req.sessionToken);
  const session = await promoteSession(req);
  setSessionCookie(res, session);
  res.json({ data: { recoveryCodes, csrfToken: accounts.csrfTokenFor(session.token) } });
});
mfaRouter.post('/verify', validateBody(verification), async (req, res) => {
  await verify(req);
  const session = await promoteSession(req);
  if (req.body.recoveryCode) await recordSecurityEvent(req, 'recovery_code_used', req.user);
  await recordSecurityEvent(req, 'login', req.user);
  setSessionCookie(res, session);
  res.json({ data: await describeSession(session.token) });
});
mfaRouter.post('/recovery-codes', requireStaff, confirmation, async (req, res) => {
  await confirmIdentity(req);
  const recoveryCodes = await mfa.replaceRecoveryCodes(req.user);
  await recordSecurityEvent(req, 'recovery_codes_created', req.user);
  res.json({ data: { recoveryCodes } });
});
mfaRouter.post('/disable', requireStaff, confirmation, async (req, res) => {
  await mfa.assertOptional();
  await confirmIdentity(req);
  await mfa.clearMfa(req.user._id);
  await recordSecurityEvent(req, 'mfa_disabled', req.user);
  res.status(204).end();
});
