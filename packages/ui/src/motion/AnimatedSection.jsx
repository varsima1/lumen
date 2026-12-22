import { useRef } from 'react';
import { useReveal } from '@lumen/ui/hooks/useReveal';
import { useMotionReady } from './MotionProvider.jsx';
import { RevealGroup } from './Reveal.jsx';

/** A section whose `Reveal` children start together, in the order of their `index`. */
export function AnimatedSection({ as: Tag = 'section', children, ...props }) {
  const ref = useRef(null);
  const state = useReveal(ref, { enabled: useMotionReady() });
  return (
    <Tag ref={ref} {...props}>
      <RevealGroup value={state}>{children}</RevealGroup>
    </Tag>
  );
}
