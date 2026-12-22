import { useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { VIEW_PARAM } from '../products/quickViewContext.js';

const SCOPE_KEYS = ['q', 'offer', 'sort', 'page'];
const VEHICLE_KEYS = ['generation', 'engine', 'year', 'transmission', 'drivetrain', 'compatible'];
const FILTER_KEYS = [
  'brand',
  'priceMin',
  'priceMax',
  'availability',
  'discount',
  'featured',
  'package',
  'approval',
  'approvedOnly',
];
const isFilter = (key) => FILTER_KEYS.includes(key) || key.startsWith('attr.');
const isListParam = (key) => isFilter(key) || SCOPE_KEYS.includes(key) || VEHICLE_KEYS.includes(key);

/** Filters, sorting and paging live in the address, so every view can be shared and restored. */
export function useCatalogParams() {
  const [search, setSearch] = useSearchParams();
  // Campaign tags and the open quick view are not part of the list.
  const params = useMemo(
    () => Object.fromEntries([...search].filter(([key, value]) => value && isListParam(key))),
    [search],
  );

  const update = (changes) =>
    setSearch(
      (current) => {
        const next = new URLSearchParams(current);
        next.delete('page');
        next.delete(VIEW_PARAM);
        for (const [key, value] of Object.entries(changes)) {
          if (value === null || value === undefined || value === '' || value === false) next.delete(key);
          else next.set(key, value);
        }
        return next;
      },
      { preventScrollReset: true },
    );
  const values = (key) => params[key]?.split(',') ?? [];
  const toggle = (key, value) => {
    const list = values(key);
    update({
      [key]: (list.includes(value) ? list.filter((item) => item !== value) : [...list, value]).join(','),
    });
  };
  const activeKeys = Object.keys(params).filter(isFilter);
  const clear = () => update(Object.fromEntries([...activeKeys, ...VEHICLE_KEYS].map((key) => [key, null])));
  /** Address of another page of the same list, relative to the current path. */
  const pageHref = (page) => {
    const next = new URLSearchParams(search);
    next.delete(VIEW_PARAM);
    if (page > 1) next.set('page', page);
    else next.delete('page');
    return next.size ? `?${next}` : '?';
  };
  return {
    params,
    update,
    values,
    toggle,
    clear,
    pageHref,
    activeKeys,
    compatible: params.compatible === 'true',
    vehicleKeys: VEHICLE_KEYS,
  };
}
