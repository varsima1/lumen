import { Router } from 'express';
import { LANGUAGES } from '@lumen/server-core/common/localized';
import { invalid } from '@lumen/server-core/common/errors';
import { isObjectId } from '@lumen/server-core/common/validators';
import { noIndex, noStore } from '@lumen/server-core/middleware/security';
import { validateBody } from '@lumen/server-core/middleware/validate';
import { listPublicCategories } from '@lumen/server-core/modules/categories/category.service';
import { findForVehicle } from '@lumen/server-core/modules/compatibility/compatibility.service';
import { productFacets } from '@lumen/server-core/modules/products/product.facets';
import { getProduct, listProducts, productsByIds } from '@lumen/server-core/modules/products/product.service';
import { getPublicSettings, getSettings } from '@lumen/server-core/modules/settings/settings.service';
import { overridesFor } from '@lumen/server-core/modules/translations/translation.service';
import { formLimiter, rejectSpam, searchLimiter, vinLimiter } from '../../middleware/limits.js';
import { customerActivity } from '../account/activity.service.js';
import { countEvent, countProductView } from '../analytics/visits.js';
import { requireUser } from '../auth/auth.service.js';
import { availability, createBooking } from '../bookings/booking.service.js';
import { createRequest } from '../requests/request.service.js';
import { popularSearches, search, suggestions } from '../search/search.service.js';
import { decodeVin } from '../vin/vin.service.js';
import * as content from './content.service.js';
import { availabilitySchema, bookingSchema, eventSchema, inquirySchema } from './public.schemas.js';
import { searchVehicles } from '../vehicles/vehicleSearch.service.js';
import * as vehicles from './vehicles.service.js';

const languageOf = (query) => (LANGUAGES.includes(query.lang) ? query.lang : 'ka');

/** Shared caches may keep anonymous responses briefly; browsers revalidate. */
const publicCache = (seconds) => (_req, res, next) => {
  res.set('Cache-Control', `public, max-age=0, s-maxage=${seconds}`);
  next();
};
const send = (load) => async (req, res) => res.json({ data: await load(req) });

export const publicRouter = Router();
const get = (path, load, seconds = 30) => publicRouter.get(path, publicCache(seconds), send(load));

get('/bootstrap', (req) => content.bootstrap(languageOf(req.query)));
get('/settings/public', getPublicSettings);
get('/translations/:lang', (req) => overridesFor(languageOf(req.params)));

get('/categories', listPublicCategories);
get('/categories/:slug', (req) => content.getCategory(req.params.slug));
get('/brands', content.listBrands);
get('/brands/:slug', (req) => content.getBrand(req.params.slug));

publicRouter.get('/products', searchLimiter, async (req, res) => {
  const { intent, vehicle, ...result } = await listProducts(req.query);
  res.json(result);
});
publicRouter.get(
  '/products/facets',
  searchLimiter,
  publicCache(30),
  send((req) => productFacets(req.query)),
);
publicRouter.get(
  '/products/by-ids',
  send((req) => {
    const ids = String(req.query.ids ?? '')
      .split(',')
      .filter(isObjectId)
      .slice(0, 100);
    return productsByIds(ids, req.query);
  }),
);
publicRouter.get('/products/:slug', async (req, res) => {
  const product = await getProduct(req.params.slug, req.query);
  if (req.query.count !== 'false') countProductView(req, req.params.slug);
  res.json({ data: product });
});

publicRouter.get(
  '/vehicles/search',
  searchLimiter,
  send((req) => searchVehicles(req.query)),
);
for (const name of ['makes', 'models', 'generations', 'engines'])
  get(`/vehicles/${name}`, (req) => vehicles[name](req.query));
publicRouter.get(
  '/compatibility',
  send((req) => findForVehicle(req.query)),
);
publicRouter.post(
  '/vin/decode',
  vinLimiter,
  send((req) => decodeVin(req.body?.vin)),
);

publicRouter.get('/search', searchLimiter, async (req, res) => res.json(await search(req.query)));
publicRouter.get(
  '/search/suggestions',
  searchLimiter,
  send((req) => suggestions(req.query)),
);
get('/search/popular', popularSearches, 300);

get('/services', content.listServices);
get('/services/:slug', (req) => content.getService(req.params.slug));
publicRouter.get(
  '/bookings/availability',
  send((req) => {
    const parsed = availabilitySchema.safeParse(req.query);
    if (!parsed.success) throw invalid({ date: 'invalid_date' });
    return availability(parsed.data.service, parsed.data.date);
  }),
);

publicRouter.get('/posts', publicCache(30), async (req, res) => res.json(await content.listPosts(req.query)));
get('/posts/:slug', (req) => content.getPost(req.params.slug));
get('/faqs', content.listFaqs);
get('/offers', content.listOffers);
get('/banners', (req) => content.listBanners(req.query.placement));
get('/locations', content.listLocations);

const previewHeaders = [noStore, noIndex];
publicRouter.get(
  '/pages/:ref',
  (req, res, next) => (req.query.preview ? next() : next('route')),
  previewHeaders,
  send((req) => content.getPagePreview(req.params.ref, req.query.preview)),
);
get('/pages/:ref', (req) => content.getPage(req.params.ref));

publicRouter.post('/inquiries', formLimiter(), rejectSpam, validateBody(inquirySchema), async (req, res) => {
  const { number, estimatedTotalTetri } = await createRequest(req.body, req.user);
  const { showPrices } = await getSettings();
  res.status(201).json({ data: { number, ...(showPrices && { estimatedTotalTetri }) } });
});
publicRouter.post('/bookings', formLimiter(), rejectSpam, validateBody(bookingSchema), async (req, res) => {
  const { number, date, startMinute, status } = await createBooking(req.body, req.user);
  res.status(201).json({ data: { number, date, startMinute, status } });
});
publicRouter.post('/events', searchLimiter, validateBody(eventSchema), async (req, res) => {
  await countEvent(req, req.body.metric, req.body.subject);
  res.status(204).end();
});

publicRouter.get(
  '/account/activity',
  requireUser,
  noStore,
  send((req) => customerActivity(req.user)),
);
