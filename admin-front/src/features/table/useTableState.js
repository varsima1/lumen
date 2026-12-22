import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';

export const PAGE_SIZE = 25;
const SETTINGS = new Set(['limit', 'page', 'sort', 'archived', 'view']);

const isEmpty = (value) => value === null || value === undefined || value === '' || value?.length === 0;

/** Applies changes to an address. Anything but a page change returns to the first page. */
export function changeParams(current, changes) {
  const next = new URLSearchParams(current);
  if (!('page' in changes)) next.delete('page');
  for (const [key, value] of Object.entries(changes)) {
    if (isEmpty(value)) next.delete(key);
    else next.set(key, String(value));
  }
  return next;
}

/** Search, sorting, filters and page live in the address, so a view can be shared or reopened. */
export function useTableState() {
  const [search, setSearch] = useSearchParams();
  const params = useMemo(() => ({ limit: PAGE_SIZE, ...Object.fromEntries(search) }), [search]);
  const update = useCallback(
    (changes) => setSearch((current) => changeParams(current, changes), { replace: true }),
    [setSearch],
  );
  const filtered = [...search.keys()].filter((key) => !SETTINGS.has(key));
  return {
    params,
    update,
    isFiltered: filtered.length > 0,
    clear: () => update(Object.fromEntries(filtered.map((key) => [key, null]))),
    hrefFor: (page) => `?${changeParams(search, { page: page > 1 ? page : null })}`,
    valuesOf: (key) => params[key]?.split(',') ?? [],
  };
}
