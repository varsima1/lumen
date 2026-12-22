import { useRef } from 'react';
import { Dialog } from 'radix-ui';
import { XIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { AnimatedSheet } from '@lumen/ui/motion/AnimatedSheet';
import { keepOpenForToasts } from '@lumen/ui/hooks/useFocusReturn';
import { useTouchSheet } from '@lumen/ui/hooks/useMediaQuery';
import { cn } from '@lumen/ui/lib/utils';
import { IconButton } from './IconButton.jsx';
import { Popover, PopoverContent, PopoverTrigger } from './popover.jsx';

/**
 * Popover next to its trigger; on a phone, a bottom sheet with a title. `trigger` is one element that
 * accepts a ref and button props. `children` receives `{ sheet }`.
 */
export function ResponsivePopover({
  open,
  onOpenChange,
  trigger,
  title,
  align = 'start',
  tall = false,
  className,
  footer,
  children,
  ...contentProps
}) {
  const { t } = useTranslation();
  const sheet = useTouchSheet();
  const anchor = useRef(null);

  // Inside a dialog the page is locked for scrolling and pointer events; the popover needs its own lock.
  const insideDialog = open && Boolean(anchor.current?.closest('[role=dialog]'));

  return (
    <Popover open={open && !sheet} onOpenChange={onOpenChange} modal={insideDialog}>
      <span ref={anchor} className="contents">
        <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      </span>
      {sheet ? (
        <AnimatedSheet
          open={open}
          onOpenChange={onOpenChange}
          side="bottom"
          className={tall ? 'h-[85dvh]' : undefined}
        >
          <header className="flex items-center justify-between gap-3 border-b border-border py-1 pr-1 pl-4">
            <Dialog.Title className="type-item text-lg">{title}</Dialog.Title>
            <IconButton label={t('common.close')} onClick={() => onOpenChange(false)}>
              <XIcon aria-hidden />
            </IconButton>
          </header>
          <div className="flex min-h-0 grow flex-col pb-[env(safe-area-inset-bottom)]">
            {children({ sheet: true })}
          </div>
          {footer && <footer className="border-t border-border p-3">{footer}</footer>}
        </AnimatedSheet>
      ) : (
        <PopoverContent
          align={align}
          sideOffset={6}
          collisionPadding={12}
          aria-label={title}
          onInteractOutside={keepOpenForToasts}
          className={cn('w-auto gap-0 overflow-hidden p-0', className)}
          {...contentProps}
        >
          {children({ sheet: false })}
        </PopoverContent>
      )}
    </Popover>
  );
}
