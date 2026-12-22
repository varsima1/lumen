import { Router } from 'express';
import { z } from 'zod';
import { objectId, phone, requiredText } from '@lumen/server-core/common/validators';
import { noStore } from '@lumen/server-core/middleware/security';
import { validateBody } from '@lumen/server-core/middleware/validate';
import { Customer } from '@lumen/server-core/modules/accounts/customer.model';
import { emailField, newPasswordField } from '@lumen/server-core/modules/accounts/account.schemas';
import { formLimiter, loginLimiter, rejectSpam } from '../../middleware/limits.js';
import * as auth from './auth.service.js';

const { requireUser, setSessionCookie, clearSessionCookie } = auth;
const optionalPhone = z.union([z.literal(''), phone]).default('');

const loginSchema = z.object({ email: emailField, password: requiredText(200) });
const registerSchema = z.object({
  name: requiredText(120),
  email: emailField,
  phone: optionalPhone,
  password: newPasswordField,
});
const garageSchema = z.object({
  vehicles: z
    .array(
      z.object({
        clientId: requiredText(60),
        generation: objectId,
        engine: objectId.optional(),
        year: z.number().int().min(1950).max(2100).optional(),
        transmission: z.string().max(40).optional(),
        drivetrain: z.string().max(40).optional(),
        nickname: z.string().max(60).optional(),
        label: z.string().max(160).optional(),
      }),
    )
    .max(20),
});

const present = (customer, token) => ({
  id: customer._id,
  name: customer.name,
  email: customer.email,
  phone: customer.phone,
  garage: customer.garage ?? [],
  csrfToken: auth.accounts.csrfTokenFor(token),
});

function sendSession(res, { customer, ...session }) {
  setSessionCookie(res, session);
  res.json({ data: present(customer, session.token) });
}

const updateOwn = (req, changes) =>
  Customer.findByIdAndUpdate(req.user._id, changes, { returnDocument: 'after', runValidators: true }).lean();

export const authRouter = Router();
authRouter.use(noStore);

authRouter.get('/me', (req, res) =>
  res.json({ data: req.user ? present(req.user, req.sessionToken) : null }),
);
authRouter.post('/login', loginLimiter, validateBody(loginSchema), async (req, res) =>
  sendSession(res, await auth.login(req.body, req.get('user-agent'))),
);
authRouter.post('/register', formLimiter(), rejectSpam, validateBody(registerSchema), async (req, res) => {
  const session = await auth.register(req.body, req.get('user-agent'));
  res.status(201);
  sendSession(res, session);
});
authRouter.post('/logout', requireUser, async (req, res) => {
  await auth.accounts.closeSession(req.sessionToken);
  clearSessionCookie(res).status(204).end();
});
authRouter.post('/logout-all', requireUser, async (req, res) => {
  await auth.accounts.revokeSessions(req.user._id);
  clearSessionCookie(res).status(204).end();
});
authRouter.post(
  '/forgot-password',
  formLimiter(),
  validateBody(z.object({ email: emailField })),
  (req, res) => {
    auth.requestPasswordReset(req.body.email);
    res.status(202).json({ data: { accepted: true } });
  },
);
authRouter.post(
  '/reset-password',
  formLimiter(),
  validateBody(z.object({ token: requiredText(200), password: newPasswordField })),
  async (req, res) => {
    await auth.accounts.resetPassword(req.body.token, req.body.password);
    res.status(204).end();
  },
);
authRouter.post(
  '/change-password',
  requireUser,
  loginLimiter,
  validateBody(z.object({ currentPassword: requiredText(200), password: newPasswordField })),
  async (req, res) => {
    await auth.changePassword(req.user, req.body, req.sessionToken);
    res.status(204).end();
  },
);
authRouter.patch(
  '/profile',
  requireUser,
  validateBody(z.object({ name: requiredText(120), phone: optionalPhone })),
  async (req, res) => res.json({ data: present(await updateOwn(req, req.body), req.sessionToken) }),
);
authRouter.put('/garage', requireUser, validateBody(garageSchema), async (req, res) => {
  const { garage } = await updateOwn(req, { garage: req.body.vehicles });
  res.json({ data: garage });
});
