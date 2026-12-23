/** Query definitions for public data. Query keys live here only. */
import { api } from '@lumen/shared-utils/api';

/** Missing records become `null`, so pages can answer with a proper 404 instead of an error. */
const orNull = (promise) =>
  promise.catch((error) => {
    if (error.status === 404) return null;
    throw error;
  });
const MINUTE = 60_000;
const one = (key, path, params) => ({
  queryKey: [key, path, params ?? null],
  queryFn: ({ signal }) => orNull(api.get(path, params, { signal })),
});
const many = (key, path, params) => ({
  queryKey: [key, params ?? null],
  queryFn: ({ signal }) => api.get(path, params, { signal }),
});

export const bootstrapQuery = (lang) => ({
  ...many('bootstrap', '/bootstrap', { lang }),
  staleTime: 5 * MINUTE,
});
export const productsQuery = (params) => ({
  queryKey: ['products', params],
  queryFn: ({ signal }) => api.list('/products', params, { signal }),
});
export const facetsQuery = (params) => many('facets', '/products/facets', params);
export const productQuery = (slug) => ({
  ...one('product', `/products/${encodeURIComponent(slug)}`),
  staleTime: 5 * MINUTE,
});
export const productsByIdsQuery = (ids, vehicle) => ({
  queryKey: ['products-by-ids', ids, vehicle ?? null],
  queryFn: ({ signal }) =>
    ids.length ? api.get('/products/by-ids', { ids: ids.join(','), ...vehicle }, { signal }) : [],
});
export const categoryQuery = (slug) => one('category', `/categories/${encodeURIComponent(slug)}`);
export const brandsQuery = () => many('brands', '/brands');
export const brandQuery = (slug) => one('brand', `/brands/${encodeURIComponent(slug)}`);
export const servicesQuery = () => many('services', '/services');
export const serviceQuery = (slug) => one('service', `/services/${encodeURIComponent(slug)}`);
export const availabilityQuery = (service, date) => ({
  ...many('availability', '/bookings/availability', { service, date }),
  staleTime: 0,
  enabled: Boolean(service && date),
});
export const postsQuery = (params) => ({
  queryKey: ['posts', params],
  queryFn: ({ signal }) => api.list('/posts', params, { signal }),
});
export const postQuery = (slug) => one('post', `/posts/${encodeURIComponent(slug)}`);
export const faqsQuery = () => many('faqs', '/faqs');
export const offersQuery = () => many('offers', '/offers');
export const bannersQuery = (placement) => many('banners', '/banners', { placement });
/** Library photographs with an author: media fields plus `author`, `source` (address) and `license` (name); null without an API. */
export const creditsQuery = () => one('credits', '/credits');
/** `token` opens the draft it was issued for. */
export const pageQuery = (ref, token) =>
  one('page', `/pages/${encodeURIComponent(ref)}`, token ? { preview: token } : undefined);
export const searchQuery = (params) => ({
  queryKey: ['search', params],
  queryFn: ({ signal }) => api.list('/search', params, { signal }),
});
export const suggestionsQuery = (q) => many('suggestions', '/search/suggestions', { q });
export const vehicleOptionsQuery = (kind, params) => ({
  ...many(`vehicle-${kind}`, `/vehicles/${kind}`, params),
  staleTime: 10 * MINUTE,
});
export const finderQuery = (vehicle) => ({
  ...many('finder', '/compatibility', vehicle),
  enabled: Boolean(vehicle?.generation),
});
export const sessionQuery = () => ({ ...many('session', '/auth/me'), staleTime: 5 * MINUTE });
export const activityQuery = () => many('activity', '/account/activity');
