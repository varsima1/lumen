import { AnimatedDialog } from '@lumen/ui/motion/AnimatedDialog';
import { cn } from '@lumen/ui/lib/utils';
import { DialogFrame } from './DialogFrame.jsx';

const SIZES = {
  sm: 'sm:max-w-md',
  md: 'sm:max-w-xl',
  lg: 'sm:max-w-3xl',
  xl: 'sm:max-w-6xl',
};

/**
 * Dialog with a title. `onClose()` runs on Escape, on the close button and on a click outside. On a phone
 * it is a bottom sheet unless `sheet={false}`. Dialogs may be nested.
 */
export function Modal({
  open,
  onClose,
  title,
  titleHidden,
  description,
  footer,
  size = 'md',
  className,
  bodyClassName,
  children,
  ...props
}) {
  return (
    <AnimatedDialog
      open={open}
      onOpenChange={(next) => !next && onClose()}
      className={cn('relative', SIZES[size], className)}
      described={Boolean(description)}
      {...props}
    >
      <DialogFrame {...{ title, titleHidden, description, footer, bodyClassName }}>{children}</DialogFrame>
    </AnimatedDialog>
  );
}
