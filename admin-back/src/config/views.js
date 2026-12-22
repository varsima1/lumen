/**
 * Read-only views for the public server. Its database user can read these views and nothing else of
 * the catalog, so drafts, archived records and internal fields never leave the database.
 *
 * Every view starts with one simple `$match`, which keeps the indexes of the collection usable.
 * `status` and `deletedAt` stay in the result because shared queries filter by them.
 */
import mongoose from 'mongoose';
import { LIVE, PUBLISHED } from '@lumen/server-core/common/plugins';
import { OCCUPYING } from '@lumen/server-core/modules/bookings/booking.model';

const STAMPS = ['createdAt', 'updatedAt', '__v'];
const without = (...fields) => ({ $unset: fields });
const stage = (match, ...rest) => [{ $match: match }, ...rest];
const lines = (...rest) => stage(LIVE, without(...STAMPS), ...rest);

const visibleOnly = (path) => ({
  $filter: { input: { $ifNull: [path, []] }, as: 'item', cond: { $ne: ['$$item.visible', false] } },
});
const now = '$$NOW';
/** Within the optional display period. Missing limits compare as "always". */
const inPeriod = {
  $match: {
    $expr: {
      $and: [
        { $lte: [{ $ifNull: ['$startsAt', now] }, now] },
        { $gte: [{ $ifNull: ['$endsAt', now] }, now] },
      ],
    },
  },
};
const forCustomers = (...fields) => [
  { $match: { customer: { $ne: null } } },
  { $project: Object.fromEntries(['customer', 'number', 'status', ...fields].map((field) => [field, 1])) },
];

const VIEWS = {
  public_products: [
    'products',
    stage(PUBLISHED, without('stock', 'trackStock', 'lowStockThreshold', 'variants.stock', '__v')),
  ],
  public_categories: ['categories', stage(PUBLISHED, without('__v'))],
  public_brands: ['brands', stage(PUBLISHED, without('__v'))],
  public_services: ['services', stage(PUBLISHED, without('__v'))],
  public_posts: [
    'posts',
    stage(PUBLISHED, { $match: { $expr: { $lte: ['$publishedAt', now] } } }, without('__v')),
  ],
  public_faqs: ['faqs', stage(PUBLISHED, without(...STAMPS))],
  public_offers: ['offers', stage(PUBLISHED, inPeriod, without(...STAMPS))],
  public_banners: ['banners', stage(PUBLISHED, inPeriod, without(...STAMPS))],
  public_pages: [
    'pages',
    stage(PUBLISHED, without('draftSections', '__v'), { $set: { sections: visibleOnly('$sections') } }),
  ],
  public_locations: ['locations', stage(PUBLISHED, without(...STAMPS))],
  public_menus: [
    'menus',
    [
      without(...STAMPS),
      {
        $set: {
          items: {
            $map: {
              input: visibleOnly('$items'),
              as: 'entry',
              in: { $mergeObjects: ['$$entry', { children: visibleOnly('$$entry.children') }] },
            },
          },
        },
      },
    ],
  ],
  public_media: ['media', [without('key', 'variants.key', 'folder', 'mimeType', ...STAMPS)]],
  public_settings: ['settings', [without('notificationEmail', 'booking.closedDates.reason', ...STAMPS)]],
  public_vehicle_makes: ['vehiclemakes', lines()],
  public_vehicle_models: ['vehiclemodels', lines()],
  public_vehicle_generations: ['vehiclegenerations', lines()],
  public_engines: ['engines', lines()],
  public_vehicle_specifications: [
    'vehiclespecifications',
    stage({ $or: [{ verifiedAt: { $ne: null } }, { isSample: true }] }, without('notes', ...STAMPS)),
  ],
  public_compatibilities: [
    'compatibilities',
    [
      without('adminNotes', 'verifiedBy', ...STAMPS),
      {
        $set: {
          sourceReference: { $cond: [{ $eq: ['$status', 'unverified'] }, '', '$sourceReference'] },
        },
      },
    ],
  ],
  public_translations: ['translations', [without(...STAMPS)]],
  public_redirects: ['redirects', [without('automatic', ...STAMPS)]],
  public_search_synonyms: ['searchsynonyms', stage({ active: true }, without(...STAMPS))],
  public_search_terms: ['searchterms', [without('__v')]],
  booking_load: [
    'bookings',
    [
      { $match: { status: { $in: OCCUPYING } } },
      { $project: { _id: 0, date: 1, startMinute: 1, endMinute: 1, status: 1 } },
    ],
  ],
  customer_requests: [
    'requests',
    forCustomers('type', 'estimatedTotalTetri', 'createdAt', 'items.name', 'items.quantity'),
  ],
  customer_bookings: ['bookings', forCustomers('serviceName', 'date', 'startMinute')],
};

export const VIEW_NAMES = Object.keys(VIEWS);

/** Creates missing views and updates changed ones. Never touches a real collection. */
export async function ensurePublicViews() {
  const { db } = mongoose.connection;
  const found = await db.listCollections({ name: { $in: VIEW_NAMES } }).toArray();
  const existing = new Map(found.map((entry) => [entry.name, entry]));
  for (const [name, [viewOn, pipeline]] of Object.entries(VIEWS)) {
    const { type, options } = existing.get(name) ?? {};
    if (!type) await db.createCollection(name, { viewOn, pipeline });
    else if (type !== 'view') throw new Error(`"${name}" exists as a collection and cannot become a view.`);
    else if (options.viewOn !== viewOn || JSON.stringify(options.pipeline) !== JSON.stringify(pipeline))
      await db.command({ collMod: name, viewOn, pipeline });
  }
}
