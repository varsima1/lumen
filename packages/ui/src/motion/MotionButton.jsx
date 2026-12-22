import { AnimatePresence } from 'motion/react';
import * as m from 'motion/react-m';
import { CheckIcon } from 'lucide-react';
import { DURATION, SPRING } from '@lumen/design-tokens/motion';
import { Button } from '@lumen/ui/components/button';
import { useMotionReady } from './MotionProvider.jsx';

const PressableButton = m.create(Button);

/**
 * Button that gives way under the finger. With `done`, its label changes to a tick and `doneLabel`, for
 * example after adding a product to the request. Takes every prop of `Button`.
 */
export function MotionButton({ done = false, doneLabel, children, ...props }) {
  const initial = useMotionReady() && { opacity: 0, y: 8 };
  return (
    <PressableButton whileTap={{ scale: 0.97 }} transition={SPRING} {...props}>
      <AnimatePresence mode="wait" initial={false}>
        <m.span
          key={done ? 'done' : 'idle'}
          className="inline-flex items-center gap-2"
          initial={initial}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: DURATION.micro }}
        >
          {done && <CheckIcon aria-hidden />}
          {done ? doneLabel : children}
        </m.span>
      </AnimatePresence>
    </PressableButton>
  );
}
