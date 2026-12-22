/** URL parameters that influence product lists. Anything else is ignored, also in cache keys. */
export const ATTRIBUTE_PARAM = /^attr\.[a-z][a-z0-9_]{1,40}$/;
const PARAMS = new Set([
  'q',
  'category',
  'brand',
  'offer',
  'sort',
  'page',
  'limit',
  'priceMin',
  'priceMax',
  'availability',
  'discount',
  'featured',
  'package',
  'approval',
  'approvedOnly',
  'compatible',
  'generation',
  'engine',
  'year',
  'transmission',
  'drivetrain',
]);

export const isProductParam = (name) => PARAMS.has(name) || ATTRIBUTE_PARAM.test(name);

const PAGING = new Set(['page', 'limit', 'sort']);

/** Stable cache key of the parameters that decide which products match. */
export const selectionKey = (query) =>
  JSON.stringify(
    Object.entries(query)
      .filter(([name, value]) => value && isProductParam(name) && !PAGING.has(name))
      .map(([name, value]) => [name, String(value)])
      .sort(([a], [b]) => (a < b ? -1 : 1)),
  );
