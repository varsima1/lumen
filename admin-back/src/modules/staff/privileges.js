import { conflict, forbidden } from '@lumen/server-core/common/errors';
import { LIVE } from '@lumen/server-core/common/plugins';
import { permissionsOf } from '../auth/auth.middleware.js';
import { can, SUPER_ADMIN } from './permissions.js';
import { Admin, Role } from './staff.models.js';

/** Nobody can hand out, or act on, privileges they do not hold themselves. */
export function assertWithinPrivileges(actor, permissions) {
  const own = permissionsOf(actor);
  if (permissions.some((permission) => !can(own, permission))) throw forbidden('insufficient_privileges');
}

export async function assertCanManage(actor, account) {
  const role = await Role.findById(account.role).lean();
  assertWithinPrivileges(actor, role?.permissions ?? []);
}

export async function assertAnotherSuperAdmin(account) {
  const role = await Role.findOne({ key: SUPER_ADMIN }).lean();
  if (!role || !account.role?.equals(role._id)) return;
  const others = await Admin.exists({ _id: { $ne: account._id }, role: role._id, active: true, ...LIVE });
  if (!others) throw conflict('last_super_admin');
}
