import { createContext, useContext, useRef } from 'react';
import { DURATION, EASE, STAGGER } from '@lumen/design-tokens/motion';
import { useReveal } from '@lumen/ui/hooks/useReveal';
import { useMotionReady } from './MotionProvider.jsx';
import { TAGS } from './tags.js';

/** State shared by the parts of an AnimatedSection. */
export const RevealGroup = createContext(null);

/**
 * Lifts content into place when it scrolls into view. Only position changes: the content stays readable
 * at every moment, also in print and without JavaScript. Use it once or twice per page.
 */
export function Reveal({ as = 'div', index = 0, distance = 28, children, ...props }) {
  const ref = useRef(null);
  const group = useContext(RevealGroup);
  const ready = useMotionReady();
  const own = useReveal(ref, { enabled: ready && !group });
  const state = group ?? own;
  const Tag = TAGS[as];
  return (
    <Tag
      ref={ref}
      initial={false}
      animate={{ y: state === 'hidden' ? distance : 0 }}
      transition={
        state === 'shown'
          ? { duration: DURATION.image, ease: EASE.out, delay: index * STAGGER }
          : { duration: 0 }
      }
      {...props}
    >
      {children}
    </Tag>
  );
}
