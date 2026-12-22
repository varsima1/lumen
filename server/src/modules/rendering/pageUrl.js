import { isProductParam } from '@lumen/server-core/modules/products/product.params';

/** Parameters the pages read, besides the product filters. */
const PAGE_PARAMS = new Set(['service', 'kind', 'topic']);
const MAX_LENGTH = 1500;

/**
 * Address used for rendering and as cache key: known, non-empty parameters in a stable order.
 * Tracking and invented parameters neither trigger another render nor end up in cached HTML.
 */
export function normalizePageUrl(originalUrl) {
  const { pathname, searchParams } = new URL(originalUrl, 'http://localhost');
  const known = [...searchParams]
    .filter(([name, value]) => value && (isProductParam(name) || PAGE_PARAMS.has(name)))
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  const query = new URLSearchParams(known).toString().slice(0, MAX_LENGTH);
  return pathname + (query && `?${query}`);
}
