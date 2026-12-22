import { createPersistentStore } from '@lumen/shared-utils/persistentStore';

const LIMIT = 8;
export const searchHistoryStore = createPersistentStore('search-history', []);

export function rememberSearch(text) {
  const query = text.trim().slice(0, 120);
  if (query)
    searchHistoryStore.set((list) =>
      [query, ...list.filter((item) => item.toLowerCase() !== query.toLowerCase())].slice(0, LIMIT),
    );
}
