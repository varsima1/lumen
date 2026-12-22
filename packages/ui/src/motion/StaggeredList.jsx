import { AnimatePresence } from 'motion/react';
import { DURATION, EASE, STAGGER } from '@lumen/design-tokens/motion';
import { cn } from '@lumen/ui/lib/utils';
import { useMotionReady } from './MotionProvider.jsx';
import { TAGS } from './tags.js';

const MAX_DELAY_STEPS = 8;

/**
 * A list or grid that re-flows when its items change: removed items fade, the others move to their new
 * place, new ones appear one after another. The first render is not animated.
 */
export function StaggeredList({
  items,
  getKey = (item) => item._id ?? item.id,
  as: List = 'ul',
  itemAs = 'li',
  className,
  itemClassName,
  children,
  ...props
}) {
  const ready = useMotionReady();
  const Item = TAGS[itemAs];
  return (
    <List className={cn('relative', className)} {...props}>
      <AnimatePresence mode="popLayout" initial={false}>
        {items.map((item, index) => (
          <Item
            key={getKey(item)}
            layout={ready ? 'position' : false}
            initial={ready && { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, transition: { duration: DURATION.micro } }}
            transition={{
              duration: DURATION.page,
              ease: EASE.out,
              delay: Math.min(index, MAX_DELAY_STEPS) * STAGGER,
              layout: { duration: DURATION.page, ease: EASE.out },
            }}
            className={itemClassName}
          >
            {children(item, index)}
          </Item>
        ))}
      </AnimatePresence>
    </List>
  );
}
