/** Query definitions for the admin panel. Everything lives under the `admin` key. */
import { api } from '@lumen/shared-utils/api';

const one = (key, path, params) => ({
  queryKey: ['admin', ...key],
  queryFn: ({ signal }) => api.get(path, params, { signal }),
});

export const metaQuery = () => ({ ...one(['meta'], '/admin/meta'), staleTime: Infinity });
export const resourceListQuery = (resource, params) => ({
  queryKey: ['admin', 'resource', resource, 'list', params],
  queryFn: ({ signal }) => api.list(`/admin/${resource}`, params, { signal }),
});
export const recordQuery = (resource, id) => ({
  ...one(['resource', resource, 'record', id], `/admin/${resource}/${id}`),
  enabled: Boolean(id),
  gcTime: 0,
  staleTime: 0,
});
/** Changes of one record, newest first. The audit log has no filter by record, so it is narrowed here. */
export const historyQuery = (resource, id, label) => ({
  queryKey: ['admin', 'history', resource, id, label],
  queryFn: ({ signal }) =>
    api
      .list('/admin/audit', { resource, q: label, limit: 100, sort: '-createdAt' }, { signal })
      .then(({ data }) => data.filter(({ targetId }) => targetId === id)),
});
export const searchQuery = (q) => ({ ...one(['search', q], '/admin/search', { q }), enabled: q.length > 1 });
export const dashboardQuery = () => one(['dashboard'], '/admin/dashboard');
export const analyticsQuery = (days) => one(['analytics', days], '/admin/analytics', { days });
export const notificationsQuery = () => ({
  ...one(['notifications'], '/admin/notifications'),
  refetchInterval: 60_000,
});
export const adminSettingsQuery = () => ({ ...one(['settings'], '/admin/settings'), staleTime: 0 });
export const securityQuery = () => one(['security'], '/admin/security');
export const securityEventsQuery = (params) => ({
  queryKey: ['admin', 'security', 'events', params],
  queryFn: ({ signal }) => api.list('/admin/security/events', params, { signal }),
  staleTime: 0,
});
export const ownSessionsQuery = () => ({ ...one(['sessions'], '/auth/sessions'), staleTime: 0 });
export const staffSessionsQuery = (id) => ({
  ...one(['sessions', id], `/admin/users/${id}/sessions`),
  staleTime: 0,
});
export const overridesQuery = () => one(['translations'], '/admin/translations');
export const missingTranslationsQuery = () => one(['translations', 'missing'], '/admin/translations/missing');
export const seoReportQuery = () => one(['seo'], '/admin/seo/report');
export const categoryAttributesQuery = (category) => ({
  ...one(['category-attributes', category], `/admin/categories/${category}/attributes`),
  enabled: Boolean(category),
});
export const calendarQuery = (from, to) =>
  one(['resource', 'bookings', 'calendar', from, to], '/admin/bookings/calendar', { from, to });
export const importsQuery = () => one(['imports'], '/admin/imports');
const BUSY = ['parsing', 'queued', 'running'];
export const isBusy = (job) => BUSY.includes(job?.status);
export const importQuery = (id) => ({
  ...one(['imports', id], `/admin/imports/${id}`),
  staleTime: 0,
  refetchInterval: ({ state }) => (isBusy(state.data) ? 1000 : false),
});
