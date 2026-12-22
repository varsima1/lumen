/** What archiving or deleting means depends on the kind of record; kinds with one meaning share a text. */
const KIND = {
  products: 'product',
  categories: 'category',
  brands: 'brand',
  services: 'service',
  posts: 'page',
  pages: 'page',
  faqs: 'content',
  offers: 'content',
  banners: 'content',
  locations: 'content',
  'vehicle-makes': 'vehicle',
  'vehicle-models': 'vehicle',
  'vehicle-generations': 'vehicle',
  'vehicle-engines': 'vehicle',
  'vehicle-specifications': 'specification',
  compatibility: 'compatibility',
  synonyms: 'synonym',
  redirects: 'redirect',
  staff: 'staff',
  roles: 'role',
  customers: 'customer',
  bookings: 'booking',
  inquiries: 'inquiry',
  media: 'media',
};

/** Translation keys of the lines shown before a removal. */
export const consequencesOf = (resource, action) => [
  `admin.consequence.${KIND[resource]}`,
  action === 'delete' ? 'admin.consequence.permanent' : 'admin.consequence.reversible',
];
