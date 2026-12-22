import { AnimatePresence } from 'motion/react';
import * as m from 'motion/react-m';
import { Dialog } from 'radix-ui';
import { DURATION, EASE, SPRING } from '@lumen/design-tokens/motion';
import { keepOpenForToasts, useFocusReturn } from '@lumen/ui/hooks/useFocusReturn';
import { useMediaQuery } from '@lumen/ui/hooks/useMediaQuery';
import { cn } from '@lumen/ui/lib/utils';
import { useMotionReady } from './MotionProvider.jsx';

export function DialogBackdrop() {
  return (
    <Dialog.Overlay asChild forceMount>
      <m.div
        className="fixed inset-0 z-50 bg-overlay"
        initial={useMotionReady() && { opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: DURATION.component }}
      />
    </Dialog.Overlay>
  );
}

/**
 * Centred dialog surface; a bottom sheet under 640 px unless `sheet={false}`. With `layoutId` it grows out
 * of the `SharedLayoutCard` with the same id. Needs a `Dialog.Title` inside (`Modal` provides one).
 */
export function AnimatedDialog({
  open,
  onOpenChange,
  sheet = true,
  layoutId,
  initialFocus,
  described = false,
  className,
  children,
  ...props
}) {
  const ready = useMotionReady();
  const small = useMediaQuery('(max-width: 639px)');
  const focus = useFocusReturn(initialFocus);
  const away = small && sheet ? { y: '100%' } : { opacity: 0, y: 14 };
  const motion = layoutId
    ? { layoutId: ready ? layoutId : undefined, transition: SPRING }
    : {
        initial: ready && away,
        animate: { opacity: 1, y: 0 },
        exit: { ...away, transition: { duration: DURATION.component, ease: EASE.inOut } },
        transition: { duration: DURATION.page, ease: EASE.out },
      };
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <AnimatePresence>
        {open && (
          <Dialog.Portal key="dialog" forceMount>
            <DialogBackdrop />
            <div
              className={cn(
                'pointer-events-none fixed inset-0 z-50 grid justify-items-center',
                sheet ? 'items-end sm:items-center sm:p-6' : 'items-center p-4 sm:p-6',
              )}
            >
              <Dialog.Content
                asChild
                forceMount
                {...(!described && { 'aria-describedby': undefined })}
                onInteractOutside={keepOpenForToasts}
                {...focus}
                {...props}
              >
                <m.div
                  {...motion}
                  className={cn(
                    'flex max-h-[92dvh] w-full flex-col overflow-hidden bg-popover text-popover-foreground shadow-float outline-none',
                    sheet ? 'rounded-t-md sm:rounded-md' : 'rounded-md',
                    className,
                  )}
                >
                  {children}
                </m.div>
              </Dialog.Content>
            </div>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}
