/** Small in-process TTL caches. A content change clears all of them (see revision.js). */
const caches = new Set();

/** Every cache is bounded on its own, so visitor-controlled keys cannot evict shared entries. */
export function createCache(maxEntries) {
  const entries = new Map();
  caches.add(entries);

  return async function cached(key, ttlMs, load) {
    const hit = entries.get(key);
    if (hit && hit.expiresAt > Date.now()) return hit.value;
    // Mongoose queries are thenables that run once, so they are turned into a shareable promise.
    const entry = { value: Promise.resolve(load()), expiresAt: Date.now() + ttlMs };
    entries.delete(key);
    if (entries.size >= maxEntries) entries.delete(entries.keys().next().value);
    entries.set(key, entry);
    try {
      return await entry.value;
    } catch (error) {
      if (entries.get(key) === entry) entries.delete(key);
      throw error;
    }
  };
}

/** Shared site data: settings, menus, categories and similar fixed keys. */
export const cached = createCache(200);
/** Entries whose key contains visitor input. */
export const cachedByVisitor = createCache(500);

export const clearCache = () => caches.forEach((entries) => entries.clear());
