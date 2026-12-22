import { Dialog } from 'radix-ui';
import { XIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useOverflow } from '@lumen/ui/hooks/useOverflow';
import { cn } from '@lumen/ui/lib/utils';
import { IconButton } from './IconButton.jsx';

/** Heading, scrolling body and footer shared by `Modal` and `Drawer`. */
export function DialogFrame({ title, titleHidden, description, footer, bodyClassName, children }) {
  const { t } = useTranslation();
  const [bodyRef, scrolls] = useOverflow();
  return (
    <>
      <header
        className={cn(
          'flex shrink-0 items-start justify-between gap-4 pt-3 pr-3 pb-3 pl-5 sm:pl-6',
          titleHidden ? 'absolute top-0 right-0 z-10 p-2' : 'border-b border-border',
        )}
      >
        <div className={cn('min-w-0 py-2', titleHidden && 'sr-only')}>
          <Dialog.Title className="text-xl leading-tight font-semibold">{title}</Dialog.Title>
          {description && (
            <Dialog.Description className="mt-1.5 text-muted-foreground">{description}</Dialog.Description>
          )}
        </div>
        <Dialog.Close asChild>
          <IconButton label={t('common.close')} className={titleHidden && 'bg-popover'}>
            <XIcon aria-hidden />
          </IconButton>
        </Dialog.Close>
      </header>
      <div
        ref={bodyRef}
        tabIndex={scrolls ? 0 : undefined}
        role={scrolls ? 'group' : undefined}
        aria-label={scrolls && typeof title === 'string' ? title : undefined}
        className={cn(
          'min-h-0 grow overflow-y-auto overscroll-contain px-5 py-5 -outline-offset-2 sm:px-6',
          bodyClassName,
        )}
      >
        <div>{children}</div>
      </div>
      {footer && (
        <footer className="flex shrink-0 flex-col-reverse gap-2 border-t border-border px-5 py-4 sm:flex-row sm:justify-end sm:gap-3 sm:px-6">
          {footer}
        </footer>
      )}
    </>
  );
}
