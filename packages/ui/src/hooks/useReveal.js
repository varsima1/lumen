import { useEffect, useLayoutEffect, useState } from 'react';
import { useReducedMotion } from 'motion/react';

const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/**
 * 'static' on the server, during hydration and for anything already on screen; 'hidden' for elements still
 * below the screen; 'shown' once they enter it.
 */
export function useReveal(ref, { enabled = true } = {}) {
  const [state, setState] = useState('static');
  const reduced = useReducedMotion();

  useBrowserLayoutEffect(() => {
    if (!enabled || reduced || typeof IntersectionObserver === 'undefined') return undefined;
    const node = ref.current;
    if (node.getBoundingClientRect().top < window.innerHeight) return undefined;
    setState('hidden');
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setState('shown');
        observer.disconnect();
      },
      { rootMargin: '0px 0px -12% 0px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [ref, enabled, reduced]);

  return state;
}
