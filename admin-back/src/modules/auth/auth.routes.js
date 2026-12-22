import { Router } from 'express';
import { z } from 'zod';
import { phone, requiredText } from '@lumen/server-core/common/validators';
import { noStore } from '@lumen/server-core/middleware/security';
import { validateBody } from '@lumen/server-core/middleware/validate';
import { emailField, newPasswordField } from '@lumen/server-core/modules/accounts/account.schemas';
import { passwordLimiter } from '../../middleware/limits.js';
import { recordSecurityEvent } from '../audit/audit.model.js';
import { Admin } from '../staff/staff.models.js';
import { requireStaff } from './auth.middleware.js';
import * as auth from './auth.service.js';
import { mfaRouter } from './mfa.routes.js';
import {
  accounts,
  clearSessionCookie,
  closeSessionOf,
  listSessions,
  requireUser,
  setSessionCookie,
} from './session.service.js';
import { describeSession } from './session.view.js';

export const authRouter = Router();
authRouter.use(noStore);

authRouter.get('/me', async (req, res) => res.json({ data: await describeSession(req.sessionToken) }));
authRouter.post(
  '/login',
  validateBody(z.object({ email: emailField, password: requiredText(200) })),
  async (req, res) => {
    const session = await auth.login(req);
    setSessionCookie(res, session);
    res.json({ data: await describeSession(session.token) });
  },
);
authRouter.use('/mfa', requireUser, mfaRouter);

authRouter.post('/logout', requireUser, async (req, res) => {
  await accounts.closeSession(req.sessionToken);
  await recordSecurityEvent(req, 'logout', req.user);
  clearSessionCookie(res).status(204).end();
});
authRouter.post('/logout-all', requireStaff, async (req, res) => {
  await accounts.revokeSessions(req.user._id);
  await recordSecurityEvent(req, 'sessions_revoked', req.user);
  clearSessionCookie(res).status(204).end();
});
authRouter.post(
  '/forgot-password',
  passwordLimiter(),
  validateBody(z.object({ email: emailField })),
  (req, res) => {
    auth.requestPasswordReset(req);
    res.status(202).json({ data: { accepted: true } });
  },
);
authRouter.post(
  '/reset-password',
  passwordLimiter(),
  validateBody(z.object({ token: requiredText(200), password: newPasswordField })),
  async (req, res) => {
    await auth.resetPassword(req);
    res.status(204).end();
  },
);
authRouter.post(
  '/change-password',
  requireStaff,
  validateBody(z.object({ currentPassword: requiredText(200), password: newPasswordField })),
  async (req, res) => {
    await auth.changePassword(req);
    res.status(204).end();
  },
);
authRouter.patch(
  '/profile',
  requireStaff,
  validateBody(z.object({ name: requiredText(120), phone: z.union([z.literal(''), phone]).default('') })),
  async (req, res) => {
    await Admin.updateOne({ _id: req.user._id }, req.body, { runValidators: true });
    res.json({ data: await describeSession(req.sessionToken) });
  },
);

authRouter.get('/sessions', requireStaff, async (req, res) =>
  res.json({ data: await listSessions(req.user._id, req.session) }),
);
authRouter.delete('/sessions/:id', requireStaff, async (req, res) => {
  await closeSessionOf(req.user._id, req.params.id);
  await recordSecurityEvent(req, 'sessions_revoked', req.user);
  if (req.session._id.equals(req.params.id)) clearSessionCookie(res);
  res.status(204).end();
});
