export const AREAS = [
  'catalog',
  'vehicles',
  'services',
  'bookings',
  'inquiries',
  'customers',
  'content',
  'media',
  'seo',
  'translations',
  'imports',
  'analytics',
  'settings',
  'users',
  'audit',
];
export const PERMISSIONS = AREAS.flatMap((area) => [`${area}:read`, `${area}:write`]);
export const SUPER_ADMIN = 'super_admin';

const full = (...areas) => areas.flatMap((area) => [`${area}:read`, `${area}:write`]);
const read = (...areas) => areas.map((area) => `${area}:read`);

export const SYSTEM_ROLES = [
  {
    key: SUPER_ADMIN,
    name: { ka: 'სუპერ ადმინისტრატორი', en: 'Super Administrator', ru: 'Суперадминистратор' },
    permissions: ['*'],
  },
  {
    key: 'administrator',
    name: { ka: 'ადმინისტრატორი', en: 'Administrator', ru: 'Администратор' },
    permissions: PERMISSIONS,
  },
  {
    key: 'catalog_manager',
    name: { ka: 'კატალოგის მენეჯერი', en: 'Catalog Manager', ru: 'Менеджер каталога' },
    permissions: [...full('catalog', 'vehicles', 'media', 'imports'), ...read('analytics', 'inquiries')],
  },
  {
    key: 'content_manager',
    name: { ka: 'კონტენტის მენეჯერი', en: 'Content Manager', ru: 'Контент-менеджер' },
    permissions: [
      ...full('content', 'media', 'seo', 'translations'),
      ...read('catalog', 'services', 'analytics'),
    ],
  },
  {
    key: 'service_manager',
    name: { ka: 'სერვისის მენეჯერი', en: 'Service Manager', ru: 'Менеджер сервиса' },
    permissions: [
      ...full('services', 'bookings', 'inquiries', 'customers'),
      ...read('catalog', 'vehicles', 'media', 'analytics'),
    ],
  },
  {
    key: 'viewer',
    name: { ka: 'დამკვირვებელი', en: 'Viewer', ru: 'Наблюдатель' },
    permissions: read(
      'catalog',
      'vehicles',
      'services',
      'content',
      'media',
      'seo',
      'translations',
      'analytics',
    ),
  },
];

export const can = (permissions, needed) => permissions.includes('*') || permissions.includes(needed);
