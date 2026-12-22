import { permissionsOf } from './auth.middleware.js';
import { accounts } from './session.service.js';
import { mfaState } from './mfa.service.js';

/** The signed-in account, its CSRF token and what two-factor authentication still requires. */
export async function describeSession(token) {
  const session = token && (await accounts.resolveSession(token, 'role'));
  if (!session) return { user: null, csrfToken: null, mfa: 'none' };
  const { account } = session;
  return {
    user: {
      _id: account._id,
      name: account.name,
      email: account.email,
      phone: account.phone,
      role: account.role && { key: account.role.key, name: account.role.name },
      permissions: permissionsOf(account),
      mfaEnabled: Boolean(account.mfa?.enabled),
    },
    csrfToken: accounts.csrfTokenFor(token),
    mfa: await mfaState(account, session),
  };
}
