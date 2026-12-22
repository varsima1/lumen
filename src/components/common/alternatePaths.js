/** Translated address of the current page, published by <Seo> and used by the language switcher. */
import { useSyncExternalStore } from 'react';

let current = null;
const listeners = new Set();
const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export function publishAlternatePaths(pathFor) {
  current = pathFor ?? null;
  listeners.forEach((listener) => listener());
}
export const useAlternatePaths = () =>
  useSyncExternalStore(
    subscribe,
    () => current,
    () => null,
  );
