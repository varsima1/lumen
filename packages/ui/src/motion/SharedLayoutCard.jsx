import { SPRING } from '@lumen/design-tokens/motion';
import { TAGS } from './tags.js';

/**
 * Two elements with the same `layoutId`, one on a card and one in an `AnimatedDialog`, become one moving
 * element: the quick view grows out of the card and returns to it. The id has to be there from the first render,
 * because the animation engine registers shared elements only when they mount.
 */
export function SharedLayoutCard({ layoutId, as = 'div', children, ...props }) {
  const Tag = TAGS[as];
  return (
    <Tag layoutId={layoutId} transition={SPRING} {...props}>
      {children}
    </Tag>
  );
}
