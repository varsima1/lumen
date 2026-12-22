import { CornerUpRight, History, KeyRound, SpellCheck, UserCog } from 'lucide-react';

/** Areas worth filtering the log by. Rare ones are found with the search. */
const AUDITED = [
  'products',
  'categories',
  'brands',
  'compatibility',
  'services',
  'bookings',
  'inquiries',
  'customers',
  'pages',
  'posts',
  'offers',
  'banners',
  'staff',
  'roles',
];

export const synonyms = {
  icon: SpellCheck,
  permission: 'seo',
  columns: [
    { key: 'terms', type: 'tags', primary: true },
    { key: 'active', type: 'boolean' },
  ],
  filters: [{ key: 'active', boolean: true }],
  sections: [
    {
      title: 'main',
      fields: [
        { name: 'terms', type: 'tags', required: true, wide: true, hint: 'synonyms' },
        { name: 'active', type: 'boolean', default: true },
      ],
    },
  ],
};
export const redirects = {
  icon: CornerUpRight,
  permission: 'seo',
  columns: [
    { key: 'from', type: 'code', primary: true, sort: 'from' },
    { key: 'to', type: 'code', sort: 'to' },
    { key: 'permanent', type: 'boolean' },
    { key: 'automatic', type: 'boolean' },
  ],
  filters: [{ key: 'automatic', boolean: true }],
  sections: [
    {
      title: 'main',
      text: 'redirects',
      fields: [
        { name: 'from', type: 'link', required: true },
        { name: 'to', type: 'link', required: true },
        { name: 'permanent', type: 'boolean', default: true, hint: 'permanent' },
      ],
    },
  ],
};
export const staff = {
  icon: UserCog,
  permission: 'users',
  summary: 'staff',
  columns: [
    { key: 'name', type: 'text', primary: true, sort: 'name' },
    { key: 'email', type: 'text', sort: 'email' },
    { key: 'role', type: 'reference' },
    { key: 'mfaEnabled', type: 'boolean' },
    { key: 'active', type: 'active' },
    { key: 'lastLoginAt', type: 'datetime', sort: 'lastLoginAt' },
  ],
  filters: [
    { key: 'role', resource: 'roles' },
    { key: 'active', boolean: true },
  ],
  sections: [
    {
      title: 'main',
      fields: [
        { name: 'name', type: 'text', required: true },
        { name: 'email', type: 'email', required: true },
        { name: 'phone', type: 'text' },
        { name: 'role', type: 'reference', resource: 'roles', required: true },
        { name: 'password', type: 'password', hint: 'staffPassword', label: 'auth.password' },
        { name: 'active', type: 'boolean', default: true },
      ],
    },
  ],
};
export const roles = {
  icon: KeyRound,
  permission: 'users',
  columns: [
    { key: 'name', type: 'localized', primary: true },
    { key: 'key', type: 'code', sort: 'key' },
    { key: 'permissions', type: 'permissionCount' },
    { key: 'system', type: 'boolean' },
  ],
  summary: 'role',
  sections: [
    {
      title: 'main',
      fields: [
        { name: 'name', type: 'localized', required: true },
        { name: 'key', type: 'text', required: true, pattern: /^[a-z_]{3,40}$/, hint: 'roleKey' },
      ],
    },
    { title: 'permissions', fields: [{ name: 'permissions', type: 'permissions', wide: true }] },
  ],
};
export const audit = {
  icon: History,
  permission: 'audit',
  noCreate: true,
  readOnly: true,
  columns: [
    { key: 'createdAt', type: 'datetime', sort: 'createdAt', primary: true },
    { key: 'userName', type: 'text' },
    { key: 'action', type: 'auditAction' },
    { key: 'resource', type: 'resourceName' },
    { key: 'label', type: 'auditTarget', label: 'admin.field.record' },
    { key: 'changes', type: 'changes' },
  ],
  filters: [
    {
      key: 'action',
      values: ['create', 'update', 'archive', 'restore', 'delete', 'import'],
      labels: 'admin.auditAction',
    },
    { key: 'resource', values: AUDITED, labels: 'admin.resource' },
    { key: 'user', resource: 'staff', permission: 'users:read', label: 'admin.field.userName' },
  ],
};
