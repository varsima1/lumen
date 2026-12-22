/** Database roles of the two applications. Each application may do exactly what its code needs. */
export const PUBLIC_ROLE = 'lumenPublic';
export const ADMIN_ROLE = 'lumenAdmin';

/** Views the admin API maintains (admin-back/src/config/views.js), plus two small collections. */
export const PUBLIC_READS = [
  'public_products',
  'public_categories',
  'public_brands',
  'public_services',
  'public_posts',
  'public_faqs',
  'public_offers',
  'public_banners',
  'public_pages',
  'public_locations',
  'public_menus',
  'public_media',
  'public_settings',
  'public_vehicle_makes',
  'public_vehicle_models',
  'public_vehicle_generations',
  'public_engines',
  'public_vehicle_specifications',
  'public_compatibilities',
  'public_translations',
  'public_redirects',
  'public_search_synonyms',
  'public_search_terms',
  'booking_load',
  'customer_requests',
  'customer_bookings',
  'revisions',
  'page_previews',
];

/** Inquiries and bookings can be added, but neither read back, changed nor removed. */
export const PUBLIC_WRITES = {
  requests: ['insert'],
  bookings: ['insert'],
  counters: ['find', 'insert', 'update'],
  locks: ['find', 'insert', 'update', 'remove'],
  metrics: ['find', 'insert', 'update'],
  searchqueries: ['find', 'insert', 'update'],
  customers: ['find', 'insert', 'update'],
  customer_sessions: ['find', 'insert', 'remove'],
  customer_password_resets: ['find', 'insert', 'remove'],
};

const privilege = (db, collection, actions) => ({ resource: { db, collection }, actions });

export const rolesFor = (db) => ({
  [PUBLIC_ROLE]: {
    privileges: [
      ...PUBLIC_READS.map((name) => privilege(db, name, ['find'])),
      ...Object.entries(PUBLIC_WRITES).map(([name, actions]) => privilege(db, name, actions)),
    ],
    roles: [],
  },
  /** `readWrite` covers collections, views and indexes; `collMod` is needed to update a view. */
  [ADMIN_ROLE]: {
    privileges: [privilege(db, '', ['collMod'])],
    roles: [{ role: 'readWrite', db }],
  },
});
