/** Navigation of the panel. The sidebar, the command menu and the breadcrumbs read the same list. */
import {
  ArrowUpDown,
  CalendarDays,
  ChartColumn,
  Images,
  Languages,
  LayoutDashboard,
  Search,
  Settings,
  ShieldCheck,
} from 'lucide-react';
import { RESOURCES } from '@/features/resources/index.js';

const resource = (name) => ({
  to: `/${name}`,
  label: `admin.resource.${name}`,
  icon: RESOURCES[name].icon,
  permission: `${RESOURCES[name].permission}:read`,
});
const screen = (name, icon, permission) => ({
  to: `/${name}`,
  label: `admin.screen.${name}`,
  icon,
  permission: `${permission}:read`,
});

export const NAVIGATION = [
  {
    key: 'overview',
    items: [
      { to: '/', label: 'admin.screen.dashboard', icon: LayoutDashboard },
      screen('analytics', ChartColumn, 'analytics'),
    ],
  },
  {
    key: 'requests',
    items: [
      { ...resource('inquiries'), count: { status: 'new' } },
      screen('calendar', CalendarDays, 'bookings'),
      { ...resource('bookings'), count: { status: 'pending' } },
      resource('customers'),
    ],
  },
  { key: 'catalog', items: ['products', 'categories', 'brands'].map(resource) },
  {
    key: 'vehicles',
    items: [
      'compatibility',
      'vehicle-makes',
      'vehicle-models',
      'vehicle-generations',
      'vehicle-engines',
      'vehicle-specifications',
    ].map(resource),
  },
  {
    key: 'content',
    items: [
      ...['pages', 'services', 'posts', 'offers', 'banners', 'faqs', 'menus', 'locations'].map(resource),
      screen('media', Images, 'media'),
    ],
  },
  {
    key: 'search',
    items: [
      screen('seo', Search, 'seo'),
      resource('redirects'),
      resource('synonyms'),
      screen('translations', Languages, 'translations'),
    ],
  },
  {
    key: 'system',
    items: [
      resource('staff'),
      resource('roles'),
      screen('security', ShieldCheck, 'users'),
      resource('audit'),
      screen('imports', ArrowUpDown, 'imports'),
      screen('settings', Settings, 'settings'),
    ],
  },
];

/** Groups with the entries a role may open; empty groups are left out. */
export const allowedNavigation = (can) =>
  NAVIGATION.map((group) => ({
    ...group,
    items: group.items.filter(({ permission }) => can(permission)),
  })).filter(({ items }) => items.length > 0);

export const isCurrent = (to, pathname) =>
  to === '/' ? pathname === '/' : pathname === to || pathname.startsWith(`${to}/`);
export const currentEntry = (pathname) =>
  NAVIGATION.flatMap(({ items }) => items).find(({ to }) => isCurrent(to, pathname));
