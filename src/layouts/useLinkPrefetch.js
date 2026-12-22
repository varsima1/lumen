import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { prefetchPage } from '../routes/prefetch.js';

/** A pointer that only passes over a link does not count as interest. */
const INTENT_MS = 70;

/** One listener for every link of the site: pointing at, touching or focusing a link prepares its page. */
export function useLinkPrefetch() {
  const client = useQueryClient();
  useEffect(() => {
    if (navigator.connection?.saveData) return undefined;
    let timer;
    const onIntent = (event) => {
      clearTimeout(timer);
      const link = event.target.closest?.('a[href]');
      if (!link || link.origin !== window.location.origin || link.pathname === window.location.pathname)
        return;
      const prepare = () => prefetchPage(client, link);
      if (event.type === 'touchstart') prepare();
      else timer = setTimeout(prepare, INTENT_MS);
    };
    const options = { passive: true };
    const events = ['pointerover', 'focusin', 'touchstart'];
    events.forEach((name) => document.addEventListener(name, onIntent, options));
    return () => {
      clearTimeout(timer);
      events.forEach((name) => document.removeEventListener(name, onIntent, options));
    };
  }, [client]);
}
