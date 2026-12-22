import { useSite } from '../../contexts/SiteContext.jsx';
import { compareStore, favoritesStore } from '../../features/products/stores.js';

/** Pages that belong to the visitor, with the number of kept products. */
export function usePersonalLinks() {
  const { to } = useSite();
  const favorites = favoritesStore.use().length;
  const compared = compareStore.use().length;
  return [
    { to: to('/account'), label: 'account.title' },
    { to: to('/garage'), label: 'garage.title' },
    { to: to('/favorites'), label: 'favorites.title', count: favorites },
    { to: to('/compare'), label: 'compare.title', count: compared },
  ];
}
