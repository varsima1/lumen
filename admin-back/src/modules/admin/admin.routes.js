import { Router } from 'express';
import { invalid, notFound } from '@lumen/server-core/common/errors';
import { isObjectId } from '@lumen/server-core/common/validators';
import { noStore } from '@lumen/server-core/middleware/security';
import { effectiveAttributes } from '@lumen/server-core/modules/categories/category.service';
import { createResourceRouter } from '../../common/resourceRouter.js';
import { publishing } from '../../common/publish.js';
import { analyticsReport } from '../analytics/analytics.service.js';
import { dashboard } from '../analytics/dashboard.service.js';
import { permissionsOf, requirePermission, requireStaff } from '../auth/auth.middleware.js';
import { calendar } from '../bookings/booking.resource.js';
import { createPagePreview } from '../content/pagePreview.service.js';
import { importRouter } from '../imports/import.routes.js';
import { mediaRouter } from '../media/media.resource.js';
import { listNotifications, markAllRead } from '../notifications/notification.service.js';
import { reindexProducts } from '../search/indexer.js';
import { securityRouter } from '../security/security.routes.js';
import { seoReport } from '../seo/seo.report.js';
import { getAdminSettings, updateSettings } from '../settings/settings.admin.js';
import { staffRouter } from '../staff/staff.routes.js';
import { missingContent } from '../translations/missing.service.js';
import { listOverrides, saveOverride } from '../translations/translation.service.js';
import { globalSearch } from './globalSearch.js';
import { adminMeta } from './meta.js';
import { RESOURCES } from './resources.js';

const allow = requirePermission;
const send = (load) => async (req, res) => res.json({ data: await load(req) });

export const adminRouter = Router();
adminRouter.use(noStore, requireStaff);

adminRouter.get('/meta', send(adminMeta));
adminRouter.get(
  '/search',
  send((req) => globalSearch(req.query.q, permissionsOf(req.user))),
);
adminRouter.get('/dashboard', allow('analytics:read'), send(dashboard));
adminRouter.get(
  '/analytics',
  allow('analytics:read'),
  send((req) => analyticsReport(Number(req.query.days) || 30)),
);
adminRouter.get(
  '/notifications',
  send((req) => listNotifications(req.user, permissionsOf(req.user))),
);
adminRouter.post('/notifications/read', async (req, res) => {
  await markAllRead(req.user, permissionsOf(req.user));
  res.status(204).end();
});

adminRouter.get('/settings', allow('settings:read'), send(getAdminSettings));
adminRouter.patch(
  '/settings',
  allow('settings:write'),
  send((req) => updateSettings(req.body ?? {}, req.user)),
);

adminRouter.get('/translations', allow('translations:read'), send(listOverrides));
adminRouter.get(
  '/translations/missing',
  allow('translations:read'),
  send(() => missingContent()),
);
adminRouter.put('/translations/:key', allow('translations:write'), async (req, res) => {
  if (!/^[\w.-]{1,160}$/.test(req.params.key)) throw invalid({ key: 'invalid' });
  await saveOverride(req.params.key, req.body?.value, req.user);
  res.status(204).end();
});

adminRouter.get('/seo/report', allow('seo:read'), send(seoReport));
adminRouter.post('/search/reindex', allow('seo:write'), async (_req, res) => {
  await publishing(() => reindexProducts());
  res.status(204).end();
});
adminRouter.get(
  '/categories/:id/attributes',
  allow('catalog:read'),
  send((req) => {
    if (!isObjectId(req.params.id)) throw notFound();
    return effectiveAttributes(req.params.id);
  }),
);
adminRouter.get(
  '/bookings/calendar',
  allow('bookings:read'),
  send((req) => calendar(req.query)),
);
adminRouter.post('/pages/:id/preview', allow('content:write'), async (req, res) =>
  res.status(201).json({ data: await createPagePreview(req.params.id) }),
);

adminRouter.use(staffRouter);
adminRouter.use('/security', securityRouter);
adminRouter.use('/imports', importRouter);
adminRouter.use('/media', mediaRouter);
for (const resource of RESOURCES) adminRouter.use(`/${resource.name}`, createResourceRouter(resource));
