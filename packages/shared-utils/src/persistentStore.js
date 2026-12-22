import { useSyncExternalStore } from 'react';

const PREFIX = 'lumen.';

const sameShape = (stored, initial) =>
  initial === null || (typeof stored === typeof initial && Array.isArray(stored) === Array.isArray(initial));

/**
 * A small localStorage-backed store that stays in sync between tabs and is safe to render on the server.
 * Read it with `use()` in render; `get()` is for event handlers.
 */
export function createPersistentStore(name, initial) {
  const key = `${PREFIX}${name}`;
  const listeners = new Set();
  let value;

  const read = () => {
    try {
      const stored = JSON.parse(localStorage.getItem(key));
      return stored !== null && sameShape(stored, initial) ? stored : initial;
    } catch {
      return initial;
    }
  };
  const get = () => (value === undefined ? (value = read()) : value);
  const notify = () => listeners.forEach((listener) => listener());

  function set(update) {
    value = typeof update === 'function' ? update(get()) : update;
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Private browsing or a full quota: the value still lives for this page view.
    }
    notify();
  }

  // Registered once, not per subscriber: a store nobody shows must not overwrite changes of another tab.
  // `key` is null when another tab clears the whole storage.
  if (typeof window !== 'undefined')
    window.addEventListener('storage', (event) => {
      if (event.key !== key && event.key !== null) return;
      value = undefined;
      notify();
    });

  function subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }

  return { get, set, use: () => useSyncExternalStore(subscribe, get, () => initial) };
}

const never = () => () => {};
/**
 * False on the server and during hydration, true afterwards. Pages built from stored lists show a neutral
 * skeleton until then instead of announcing an empty list.
 */
export const useHydrated = () =>
  useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
