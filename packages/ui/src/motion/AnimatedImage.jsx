import { useRef } from 'react';
import { cn } from '@lumen/ui/lib/utils';
import { useReveal } from '@lumen/ui/hooks/useReveal';

const PARTLY_OPEN = { clipPath: 'polygon(calc(62% + 6rem) 0, 100% 0, 100% 100%, 62% 100%)' };

/**
 * Opens a picture along the slant of the logo. `trigger="load"` is pure CSS and runs from the first paint
 * (hero); `trigger="view"` waits until the picture scrolls into view. `cut` keeps the slanted edge.
 */
export function AnimatedImage({ trigger = 'load', cut = false, className, style, children, ...props }) {
  const ref = useRef(null);
  const state = useReveal(ref, { enabled: trigger === 'view' });
  const opening = trigger === 'load' || state === 'shown';
  return (
    <div
      ref={ref}
      className={cn('overflow-hidden', cut && 'cut-slant', opening && 'slant-open', className)}
      style={state === 'hidden' ? { ...style, ...PARTLY_OPEN } : style}
      {...props}
    >
      {children}
    </div>
  );
}
