import { useRef } from 'react';
import { animate, useMotionValue } from 'motion/react';
import { SPRING } from '@lumen/design-tokens/motion';

const CLOSE_DISTANCE = 120;
/** Pixels per millisecond. */
const CLOSE_SPEED = 0.6;

/** Lets a bottom sheet be pulled down by its handle. The close button stays the alternative. */
export function useSheetDrag(onClose) {
  const y = useMotionValue(0);
  const start = useRef(null);
  const release = (event) => {
    if (!start.current) return;
    const distance = event.clientY - start.current.y;
    const speed = distance / Math.max(event.timeStamp - start.current.time, 1);
    start.current = null;
    if (event.type === 'pointerup' && (distance > CLOSE_DISTANCE || (distance > 24 && speed > CLOSE_SPEED)))
      onClose();
    else animate(y, 0, SPRING);
  };
  return {
    y,
    handle: {
      onPointerDown: (event) => {
        if (event.target.closest('button, a')) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        start.current = { y: event.clientY, time: event.timeStamp };
      },
      onPointerMove: (event) => {
        if (start.current) y.set(Math.max(0, event.clientY - start.current.y));
      },
      onPointerUp: release,
      onPointerCancel: release,
    },
  };
}
