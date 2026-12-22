import { fields, list, operation, paging, query, slug } from './openapi.helpers.js';

const vehicle = [
  query('generation', 'Vehicle generation id'),
  query('engine', 'Engine id'),
  query('year', 'Production year', { type: 'integer' }),
  query('transmission', 'manual, automatic, dct, cvt or single_speed'),
  query('drivetrain', 'fwd, rwd or awd'),
];
const filters = [
  query('category', 'Category slug'),
  query('brand', 'Comma-separated brand slugs'),
  query('priceMin', 'Minimum price in GEL', { type: 'number' }),
  query('priceMax', 'Maximum price in GEL', { type: 'number' }),
  query('availability', 'Comma-separated availability values'),
  query('discount', '`true` for discounted products'),
  query('package', 'Package sizes'),
  query('approval', 'Approval standards'),
  query('approvedOnly', '`true` for formal approvals only'),
  query('compatible', '`true` for verified compatible products'),
  query('attr.{key}', 'Category attribute: `a,b` or numeric range `1..5`'),
  query('sort', 'newest, popular, price_asc or price_desc'),
];

/** Paths of the public server, documented here because it does not publish a description. */
export const publicPaths = {
  '/bootstrap': list('Content', 'Settings, menus, categories and translations for the page shell', [
    query('lang', 'ka, en or ru'),
  ]),
  '/settings/public': list('Content', 'Public website settings'),
  '/products': list('Catalog', 'List, search and filter products', [
    query('q', 'Text or part number'),
    ...filters,
    ...vehicle,
    ...paging,
  ]),
  '/products/facets': list('Catalog', 'Filter values with counts; a facet ignores its own selection', [
    query('q', 'Text or part number'),
    ...filters,
    ...vehicle,
  ]),
  '/products/by-ids': list('Catalog', 'Products by id', [query('ids', 'Comma-separated ids')]),
  '/products/{slug}': list('Catalog', 'Product details', [slug, ...vehicle]),
  '/categories': list('Catalog', 'Category tree as a flat list'),
  '/categories/{slug}': list('Catalog', 'Category with inherited attributes', [slug]),
  '/brands': list('Catalog', 'Brands'),
  '/brands/{slug}': list('Catalog', 'Brand details', [slug]),
  '/vehicles/makes': list('Vehicles', 'Manufacturers', [query('q', 'Name filter')]),
  '/vehicles/models': list('Vehicles', 'Models of a manufacturer', [
    query('make', 'Manufacturer id'),
    query('q', 'Name filter'),
  ]),
  '/vehicles/generations': list('Vehicles', 'Generations of a model', [query('model', 'Model id')]),
  '/vehicles/engines': list('Vehicles', 'Engines of a generation', [
    query('generation', 'Generation id'),
    query('year', 'Year', { type: 'integer' }),
  ]),
  '/compatibility': list('Vehicles', 'Evidence-based product matches for a vehicle', vehicle),
  '/vin/decode': {
    post: operation('Vehicles', 'Decode a 17-character VIN', { body: fields(['vin'], { vin: 'string' }) }),
  },
  '/search': list('Search', 'Search products and content', [
    query('q', 'Text'),
    query('lang', 'Language'),
    ...filters,
    ...paging,
  ]),
  '/search/suggestions': list('Search', 'Instant suggestions', [query('q', 'Text')]),
  '/search/popular': list('Search', 'Popular searches'),
  '/services': list('Services', 'Services'),
  '/services/{slug}': list('Services', 'Service details', [slug]),
  '/bookings/availability': list('Services', 'Free start times', [
    query('service', 'Service id'),
    query('date', 'YYYY-MM-DD'),
  ]),
  '/bookings': {
    post: operation('Services', 'Request an appointment', {
      status: 201,
      body: fields(['service', 'date', 'startMinute', 'name', 'phone'], {
        service: 'string',
        date: 'string',
        startMinute: 'integer',
        name: 'string',
        phone: 'string',
        message: 'string',
        vehicle: 'object',
      }),
    }),
  },
  '/inquiries': {
    post: operation('Requests', 'Submit a product inquiry, consultation or contact message (no payment)', {
      status: 201,
      body: fields(['name', 'phone'], {
        type: { type: 'string', enum: ['inquiry', 'consultation', 'contact'] },
        name: 'string',
        phone: 'string',
        email: 'string',
        message: 'string',
        vehicle: 'object',
        items: {
          type: 'array',
          items: fields(['product', 'quantity'], {
            product: 'string',
            variant: 'string',
            quantity: 'integer',
          }),
        },
      }),
    }),
  },
  '/posts': list('Content', 'Articles and guides', paging),
  '/posts/{slug}': list('Content', 'Article', [slug]),
  '/pages/{ref}': list('Content', 'Page by key or slug', [
    { ...slug, name: 'ref' },
    query('preview', 'Token of an unpublished draft, created in the admin panel'),
  ]),
  '/faqs': list('Content', 'FAQ'),
  '/offers': list('Content', 'Active offers'),
  '/banners': list('Content', 'Active banners', [query('placement', 'home, catalog or services')]),
  '/vehicles/search': list(
    'Vehicles',
    'Catalogued variants for free text in ka, en or ru, best first: "BMW X5 2020", "კამრი 2.5". `engine` is null when a generation has no engine records',
    [
      query('q', 'Make, model, generation, engine or year'),
      query('limit', 'Number of results', { type: 'integer' }),
    ],
  ),
  '/auth/me': list('Authentication', 'Current session and CSRF token'),
  '/auth/login': {
    post: operation('Authentication', 'Sign in', {
      body: fields(['email', 'password'], {
        email: 'string',
        password: 'string',
      }),
    }),
  },
  '/auth/register': {
    post: operation('Authentication', 'Create a customer account', {
      status: 201,
      body: fields(['name', 'email', 'password'], {
        name: 'string',
        email: 'string',
        password: 'string',
        phone: 'string',
      }),
    }),
  },
  '/auth/logout': { post: operation('Authentication', 'Sign out', { status: 204, secured: true }) },
  '/auth/forgot-password': {
    post: operation('Authentication', 'Request a reset link', {
      status: 202,
      body: fields(['email'], { email: 'string' }),
    }),
  },
  '/auth/reset-password': {
    post: operation('Authentication', 'Set a new password', {
      status: 204,
      body: fields(['token', 'password'], { token: 'string', password: 'string' }),
    }),
  },
};
