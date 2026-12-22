import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useDebounced } from '@lumen/shared-utils/useDebounced';
import { useSite } from '../../contexts/SiteContext.jsx';
import { suggestionsQuery } from '../../services/queries.js';
import { labelParts } from '../vehicles/specs.js';
import { searchPath, vehicleHit } from './links.js';
import { searchHistoryStore } from './searchHistory.js';

const MIN_LENGTH = 2;
const HISTORY_SHOWN = 5;
const EMPTY = {
  products: [],
  categories: [],
  brands: [],
  services: [],
  posts: [],
  vehicles: [],
  completions: [],
  popular: [],
};
export const emptySuggestionsQuery = () => suggestionsQuery('');

/** Turns records of the site into list items: `{ key, label, hint, to, ... }`. */
function useItems() {
  const { pick, linkTo, to } = useSite();
  return {
    query: (query) => ({ key: `q-${query}`, label: query, query, to: searchPath(to, query) }),
    vehicle(hit) {
      const { label, ...target } = vehicleHit(hit);
      const { title, detail } = labelParts({ label });
      return { key: `v-${label}`, label: title, hint: detail, icon: 'car', to: to('/finder'), ...target };
    },
    product: (product) => ({
      key: product._id,
      label: pick(product.name),
      hint: [product.brand?.name, product.sku].filter(Boolean).join(', '),
      product,
      to: linkTo('products', product),
    }),
    category: (item) => ({
      key: item._id,
      label: pick(item.name),
      icon: item.icon,
      image: item.image,
      to: linkTo('categories', item),
    }),
    brand: (item) => ({ key: item._id, label: item.name, to: linkTo('brands', item) }),
    service: (item) => ({
      key: item._id,
      label: pick(item.name),
      icon: item.icon,
      to: linkTo('services', item),
    }),
    post: (item) => ({ key: item._id, label: pick(item.title), to: linkTo('blog', item) }),
  };
}

/**
 * Suggestions grouped for display. The text is debounced and React Query aborts the request of an outdated
 * one. `isIdle` means that nothing has been typed yet: the groups are then recent and popular searches.
 */
export function useSuggestions(text, enabled) {
  const { categories } = useSite();
  const history = searchHistoryStore.use();
  const items = useItems();
  const typed = text.trim();
  const q = useDebounced(typed);
  const isIdle = typed.length < MIN_LENGTH;
  const {
    data = EMPTY,
    isFetching,
    isPending,
  } = useQuery({
    ...suggestionsQuery(q.length >= MIN_LENGTH ? q : ''),
    enabled,
    placeholderData: keepPreviousData,
  });

  const popular = data.popular.filter((query) => !history.includes(query));
  // The idle list appears as a whole, so that the first entry is the highlighted one.
  const waits = isIdle && isPending;
  const groups = isIdle
    ? [
        { id: 'history', items: history.slice(0, HISTORY_SHOWN).map(items.query) },
        { id: 'popular', items: popular.map(items.query) },
        {
          id: 'categories',
          items: categories
            .filter(({ parent, featured }) => featured || !parent)
            .slice(0, 6)
            .map(items.category),
        },
      ]
    : [
        { id: 'products', items: data.products.map(items.product) },
        { id: 'completions', items: data.completions.map(items.query) },
        { id: 'vehicles', items: data.vehicles.map(items.vehicle) },
        { id: 'categories', items: data.categories.map(items.category) },
        { id: 'brands', items: data.brands.map(items.brand) },
        { id: 'services', items: data.services.map(items.service) },
        { id: 'posts', items: data.posts.map(items.post) },
      ];
  return {
    groups: waits ? [] : groups.filter((group) => group.items.length),
    correction: !isIdle && data.correctedQuery ? items.query(data.correctedQuery) : null,
    terms: isIdle ? [] : data.terms,
    isIdle,
    loading: isFetching || q !== typed,
  };
}
