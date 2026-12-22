import { AnimatedSheet } from '@lumen/ui/motion/AnimatedSheet';
import { cn } from '@lumen/ui/lib/utils';
import { DialogFrame } from './DialogFrame.jsx';

const SIZES = { sm: 'sm:max-w-sm', md: 'sm:max-w-lg', lg: 'sm:max-w-2xl', xl: 'sm:max-w-4xl' };

/** Side panel (`left`, `right`) or bottom sheet (`bottom`) with a title. Closes like `Modal`. */
export function Drawer({
  open,
  onClose,
  title,
  titleHidden,
  description,
  footer,
  side = 'right',
  size = 'md',
  className,
  bodyClassName,
  children,
  ...props
}) {
  const vertical = side === 'left' || side === 'right';
  return (
    <AnimatedSheet
      open={open}
      onOpenChange={(next) => !next && onClose()}
      side={side}
      described={Boolean(description)}
      className={cn(vertical && SIZES[size], className)}
      {...props}
    >
      <DialogFrame {...{ title, titleHidden, description, footer, bodyClassName }}>{children}</DialogFrame>
    </AnimatedSheet>
  );
}
