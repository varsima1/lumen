import { useEffect, useRef } from 'react';
import * as m from 'motion/react-m';
import { DURATION, EASE } from '@lumen/design-tokens/motion';
import { useMotionReady } from './MotionProvider.jsx';

/**
 * Fades a new page in when `id` (usually the pathname) changes. The first page is shown as it is, and the
 * old page is not held back, so navigation never waits for an animation.
 */
export function PageTransition({ id, className, children }) {
  const visited = useRef(false);
  const ready = useMotionReady();
  useEffect(() => {
    visited.current = true;
  }, []);
  return (
    <m.div
      key={id}
      className={className}
      initial={ready && visited.current ? { opacity: 0 } : false}
      animate={{ opacity: 1 }}
      transition={{ duration: DURATION.page, ease: EASE.out }}
    >
      {children}
    </m.div>
  );
}
