import { lazy } from 'react';
import { Root } from '@/app/Root.jsx';
import { AuthLayout } from '@/features/auth/AuthLayout.jsx';
import { AdminLayout } from '@/features/layout/AdminLayout.jsx';
import { Guarded, RequireStaff } from './guards.jsx';

const page = (load) => {
  const Page = lazy(load);
  return <Page />;
};
/** `permission` is omitted where the page itself decides, because it depends on the address. */
const screen = (path, load, permission) => ({
  path,
  element: permission ? <Guarded permission={permission}>{page(load)}</Guarded> : page(load),
});

export const routes = [
  {
    element: <Root />,
    children: [
      {
        element: <AuthLayout />,
        children: [
          screen('login', () => import('@/pages/LoginPage.jsx')),
          screen('forgot-password', () => import('@/pages/ForgotPasswordPage.jsx')),
          screen('reset-password', () => import('@/pages/ResetPasswordPage.jsx')),
        ],
      },
      {
        element: (
          <RequireStaff>
            <AdminLayout />
          </RequireStaff>
        ),
        children: [
          screen('', () => import('@/pages/DashboardPage.jsx')),
          screen('analytics', () => import('@/pages/AnalyticsPage.jsx'), 'analytics:read'),
          screen('calendar', () => import('@/pages/CalendarPage.jsx'), 'bookings:read'),
          screen('media', () => import('@/pages/MediaPage.jsx'), 'media:read'),
          screen('imports', () => import('@/pages/ImportsPage.jsx'), 'imports:read'),
          screen('imports/:id', () => import('@/pages/ImportPage.jsx'), 'imports:read'),
          screen('settings', () => import('@/pages/SettingsPage.jsx'), 'settings:read'),
          screen('translations', () => import('@/pages/TranslationsPage.jsx'), 'translations:read'),
          screen('seo', () => import('@/pages/SeoPage.jsx'), 'seo:read'),
          screen('security', () => import('@/pages/SecurityPage.jsx'), 'users:read'),
          screen('profile', () => import('@/pages/ProfilePage.jsx')),
          screen('inquiries', () => import('@/pages/InquiriesPage.jsx'), 'inquiries:read'),
          screen('inquiries/:id', () => import('@/pages/InquiriesPage.jsx'), 'inquiries:read'),
          screen(':resource', () => import('@/pages/ResourceListPage.jsx')),
          screen(':resource/:id', () => import('@/pages/ResourceEditPage.jsx')),
          screen('*', () => import('@/pages/NotFound.jsx')),
        ],
      },
    ],
  },
];
