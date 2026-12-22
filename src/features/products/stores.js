/** Lists kept on the visitor's device. */
import { createPersistentStore } from '@lumen/shared-utils/persistentStore';

export const COMPARE_LIMIT = 4;

/** `[{ product, variant, quantity }]` */
export const inquiryStore = createPersistentStore('inquiry', []);
export const favoritesStore = createPersistentStore('favorites', []);
export const compareStore = createPersistentStore('compare', []);

const sameItem = (a, b) => a.product === b.product && (a.variant ?? null) === (b.variant ?? null);

export function addToInquiry(product, { variant = null, quantity = 1 } = {}) {
  const item = { product, variant, quantity };
  inquiryStore.set((items) =>
    items.some((entry) => sameItem(entry, item))
      ? items.map((entry) =>
          sameItem(entry, item) ? { ...entry, quantity: Math.min(entry.quantity + quantity, 999) } : entry,
        )
      : [...items, item],
  );
}
export const setInquiryQuantity = (item, quantity) =>
  inquiryStore.set((items) =>
    items.map((entry) =>
      sameItem(entry, item) ? { ...entry, quantity: Math.min(Math.max(quantity, 1), 999) } : entry,
    ),
  );
export const removeFromInquiry = (item) =>
  inquiryStore.set((items) => items.filter((entry) => !sameItem(entry, item)));

const toggle = (list, id) => (list.includes(id) ? list.filter((item) => item !== id) : [...list, id]);
export const toggleFavorite = (id) => favoritesStore.set((list) => toggle(list, id));

/** Returns false when the comparison is already full. */
export function toggleCompare(id) {
  const list = compareStore.get();
  if (!list.includes(id) && list.length >= COMPARE_LIMIT) return false;
  compareStore.set(toggle(list, id));
  return true;
}
