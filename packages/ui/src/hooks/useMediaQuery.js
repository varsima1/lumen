import { useCallback, useSyncExternalStore } from 'react';

/** False on the server and during hydration, so both renders agree. */
export function useMediaQuery(query) {
  const subscribe = useCallback(
    (listener) => {
      const media = window.matchMedia(query);
      media.addEventListener('change', listener);
      return () => media.removeEventListener('change', listener);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  );
}

/** Phones held in the hand: long lists and calendars open as a bottom sheet there. */
export const useTouchSheet = () => useMediaQuery('(max-width: 639px) and (pointer: coarse)');
