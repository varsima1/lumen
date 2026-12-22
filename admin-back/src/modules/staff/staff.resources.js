import { conflict, invalid } from '@lumen/server-core/common/errors';
import { hashPassword, MIN_PASSWORD_LENGTH } from '@lumen/server-core/modules/accounts/password';
import { defineResource } from '../../common/resource.js';
import { recordAudit, SECURITY } from '../audit/audit.model.js';
import { revokeAccess } from '../auth/auth.service.js';
import { PERMISSIONS, SUPER_ADMIN } from './permissions.js';
import { assertAnotherSuperAdmin, assertCanManage, assertWithinPrivileges } from './privileges.js';
import { Admin, Role } from './staff.models.js';

async function preparePassword({ password, passwordHash: _ignored, ...data }) {
  if (!password) return data;
  if (String(password).length < MIN_PASSWORD_LENGTH) throw invalid({ password: 'password_too_short' });
  return { ...data, passwordHash: await hashPassword(String(password)) };
}

async function assignRole(user, id) {
  const role = await Role.findById(id).lean();
  if (!role) throw invalid({ role: 'invalid' });
  assertWithinPrivileges(user, role.permissions);
}

async function prepareStaff(input, { doc, user, isNew }) {
  if (isNew && !input.password) throw invalid({ password: 'required' });
  // Compared as the boolean that will be stored: "false" must not pass the checks below.
  if ('active' in input && typeof input.active !== 'boolean') throw invalid({ active: 'invalid' });
  if (!isNew) await assertCanManage(user, doc);
  // The own password is changed under /auth/change-password, which asks for the current one.
  if (!isNew && input.password && doc._id.equals(user._id)) throw conflict('own_account');
  if (input.role) await assignRole(user, input.role);
  const losesAccess = input.active === false || (input.role && doc.role && !doc.role.equals(input.role));
  if (!isNew && losesAccess) await assertAnotherSuperAdmin(doc);
  return preparePassword(input);
}

export const staffResource = defineResource({
  name: 'staff',
  model: Admin,
  permission: 'users',
  search: ['name', 'email', 'phone'],
  filters: ['active', 'role'],
  readOnly: ['lastLoginAt', 'mfa'],
  populate: [{ path: 'role', select: 'key name' }],
  decorate: (docs) => docs.map(({ mfa, ...account }) => ({ ...account, mfaEnabled: Boolean(mfa?.enabled) })),
  prepare: prepareStaff,
  async afterSave(doc, { previous, input, user }) {
    if (previous && (!doc.active || input.password || !doc.role.equals(previous.role)))
      await revokeAccess(doc._id);
    if (previous && input.password)
      await recordAudit(user, {
        action: 'password_set',
        resource: SECURITY,
        targetId: doc.id,
        label: doc.email,
      });
  },
  async beforeRemove(doc, user) {
    await assertCanManage(user, doc);
    await assertAnotherSuperAdmin(doc);
    await revokeAccess(doc._id);
  },
});

export const roleResource = defineResource({
  name: 'roles',
  model: Role,
  permission: 'users',
  search: ['key', 'name.ka', 'name.en', 'name.ru'],
  readOnly: ['system'],
  sort: { createdAt: 1 },
  references: [{ model: Admin, path: 'role', name: 'staff' }],
  prepare(data, { doc, user, isNew }) {
    if (!isNew) {
      if (doc.key === SUPER_ADMIN) throw conflict('system_record');
      assertWithinPrivileges(user, doc.permissions);
      if (doc.system) delete data.key;
    }
    if (data.permissions !== undefined) {
      const { permissions } = data;
      if (!Array.isArray(permissions) || permissions.some((item) => !PERMISSIONS.includes(item)))
        throw invalid({ permissions: 'invalid' });
      assertWithinPrivileges(user, permissions);
    }
    return data;
  },
  beforeRemove(doc, user) {
    if (doc.system) throw conflict('system_record');
    assertWithinPrivileges(user, doc.permissions);
  },
});
