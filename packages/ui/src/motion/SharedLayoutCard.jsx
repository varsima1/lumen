import { SPRING } from '@lumen/design-tokens/motion';
import { useMotionReady } from './MotionProvider.jsx';
import { TAGS } from './tags.js';

/**
 * Two elements with the same `layoutId`, one on a card and one in an `AnimatedDialog`, become one moving
 * element: the quick view grows out of the card and returns to it.
 */
export function SharedLayoutCard({ layoutId, as = 'div', children, ...props }) {
  const Tag = TAGS[as];
  return (
    <Tag layoutId={useMotionReady() ? layoutId : undefined} transition={SPRING} {...props}>
      {children}
    </Tag>
  );
}
