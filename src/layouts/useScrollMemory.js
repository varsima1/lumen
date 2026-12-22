import { useEffect, useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router';

const STORAGE_KEY = 'lumen.scroll';
const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

function readPositions() {
  try {
    return JSON.parse(sessionStorage.getItem(STORAGE_KEY)) ?? {};
  } catch {
    return {};
  }
}

/** The same page in another language keeps its place. */
export const withoutLanguage = (pathname) => pathname.replace(/^\/[a-z]{2}(?=\/|$)/, '');
const pageOf = (search) => new URLSearchParams(search).get('page') ?? '1';

/**
 * Scroll position and focus after navigation. Back and forward return to where the visitor was, a new page
 * starts at the top and receives focus, filters keep the place, another page of a list starts at the list.
 */
export function useScrollMemory(mainRef) {
  const location = useLocation();
  const type = useNavigationType();
  const shown = useRef(location);
  const positions = useRef(null);

  useEffect(() => {
    positions.current = readPositions();
    // The browser restores a reloaded page itself; in between, this hook is in charge.
    window.history.scrollRestoration = 'manual';
    const remember = () => {
      positions.current[shown.current.key] = Math.round(window.scrollY);
    };
    const save = () => {
      window.history.scrollRestoration = 'auto';
      try {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(positions.current));
      } catch {
        // Without storage only a reload in the middle of the history loses its position.
      }
    };
    const resume = () => {
      window.history.scrollRestoration = 'manual';
    };
    window.addEventListener('scroll', remember, { passive: true });
    window.addEventListener('pagehide', save);
    window.addEventListener('pageshow', resume);
    return () => {
      window.removeEventListener('scroll', remember);
      window.removeEventListener('pagehide', save);
      window.removeEventListener('pageshow', resume);
    };
  }, []);

  useBrowserLayoutEffect(() => {
    const previous = shown.current;
    if (previous.key === location.key) return;
    shown.current = location;
    const samePage = withoutLanguage(previous.pathname) === withoutLanguage(location.pathname);
    const scrollTo = (top) => window.scrollTo({ top, behavior: 'instant' });
    if (!samePage) mainRef.current?.focus({ preventScroll: true });
    if (type === 'POP') scrollTo(positions.current?.[location.key] ?? 0);
    else if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
    else if (!samePage) scrollTo(0);
    else if (pageOf(previous.search) !== pageOf(location.search)) scrollTo(0);
  }, [location, type, mainRef]);
}
