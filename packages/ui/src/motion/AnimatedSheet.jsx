import { AnimatePresence } from 'motion/react';
import * as m from 'motion/react-m';
import { Dialog } from 'radix-ui';
import { DURATION, EASE } from '@lumen/design-tokens/motion';
import { keepOpenForToasts, useFocusReturn } from '@lumen/ui/hooks/useFocusReturn';
import { cn } from '@lumen/ui/lib/utils';
import { DialogBackdrop } from './AnimatedDialog.jsx';
import { useMotionReady } from './MotionProvider.jsx';

const SIDES = {
  left: { away: { x: '-100%' }, place: 'inset-y-0 left-0 h-full w-full' },
  right: { away: { x: '100%' }, place: 'inset-y-0 right-0 h-full w-full' },
  bottom: { away: { y: '100%' }, place: 'inset-x-0 bottom-0 max-h-[92dvh] w-full rounded-t-md' },
  top: { away: { y: '-100%' }, place: 'inset-x-0 top-0 max-h-[92dvh] w-full' },
};

/** Panel that slides in from one side. Needs a `Dialog.Title` inside (`Drawer` provides one). */
export function AnimatedSheet({
  open,
  onOpenChange,
  side = 'right',
  initialFocus,
  described = false,
  className,
  children,
  ...props
}) {
  const ready = useMotionReady();
  const focus = useFocusReturn(initialFocus);
  const { away, place } = SIDES[side];
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <AnimatePresence>
        {open && (
          <Dialog.Portal key="sheet" forceMount>
            <DialogBackdrop />
            <Dialog.Content
              asChild
              forceMount
              {...(!described && { 'aria-describedby': undefined })}
              onInteractOutside={keepOpenForToasts}
              {...focus}
              {...props}
            >
              <m.div
                data-side={side}
                initial={ready && away}
                animate={{ x: 0, y: 0 }}
                exit={{ ...away, transition: { duration: DURATION.component, ease: EASE.inOut } }}
                transition={{ duration: DURATION.page, ease: EASE.out }}
                className={cn(
                  'fixed z-50 flex flex-col overflow-hidden bg-popover text-popover-foreground shadow-float outline-none',
                  place,
                  className,
                )}
              >
                {children}
              </m.div>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}
