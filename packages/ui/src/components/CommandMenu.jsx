import { useEffect } from 'react';
import { Dialog } from 'radix-ui';
import { SearchIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { AnimatedDialog } from '@lumen/ui/motion/AnimatedDialog';
import { cn } from '@lumen/ui/lib/utils';
import { Command, CommandGroup, CommandInput, CommandItem, CommandList } from './command.jsx';
import { Kbd } from './Kbd.jsx';

/** Opens the menu with Ctrl+K or Cmd+K. */
export function useCommandHotkey(onOpen) {
  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key.toLowerCase() !== 'k' || !(event.ctrlKey || event.metaKey) || event.altKey) return;
      event.preventDefault();
      onOpen();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onOpen]);
}

/**
 * Search-and-jump dialog. The owner filters: `groups` is `[{ id, heading, items }]` for the current `query`
 * and an item is `{ id, label, hint?, icon?, image?, shortcut?, onSelect }`. Choosing one closes the menu.
 */
export function CommandMenu({
  open,
  onClose,
  query,
  onQuery,
  groups,
  loading = false,
  title,
  placeholder,
  footer,
}) {
  const { t } = useTranslation();
  const heading = title ?? t('command.title');
  const empty = groups.every(({ items }) => !items.length);
  const choose = (item) => {
    onClose();
    item.onSelect();
  };
  return (
    <AnimatedDialog
      open={open}
      onOpenChange={(next) => !next && onClose()}
      sheet={false}
      className="max-h-[min(36rem,80dvh)] self-start sm:mt-[10vh] sm:max-w-2xl"
    >
      <Dialog.Title className="sr-only">{heading}</Dialog.Title>
      <Command shouldFilter={false} loop label={heading} className="min-h-0 grow">
        <CommandInput
          data-autofocus
          value={query}
          onValueChange={onQuery}
          placeholder={placeholder ?? t('command.placeholder')}
          className="text-lg"
        />
        <CommandList label={heading} className={cn('max-h-none grow p-1', loading && 'opacity-60')}>
          {groups.map(
            ({ id, heading: groupHeading, items }) =>
              items.length > 0 && (
                <CommandGroup key={id} heading={groupHeading}>
                  {items.map(({ icon: IconComponent, image, ...item }) => (
                    <CommandItem
                      key={item.id}
                      value={`${id}:${item.id}`}
                      onSelect={() => choose(item)}
                      className="min-h-11 gap-3 [&>svg:last-child]:hidden"
                    >
                      {image && (
                        <img
                          src={image.url ?? image}
                          alt=""
                          className="size-10 rounded-sm bg-stage object-contain"
                        />
                      )}
                      {IconComponent && (
                        <IconComponent
                          className="size-5 text-muted-foreground"
                          strokeWidth={1.75}
                          aria-hidden
                        />
                      )}
                      <span className="min-w-0 grow">
                        <span className="block">{item.label}</span>
                        {item.hint && (
                          <span className="block text-sm text-muted-foreground">{item.hint}</span>
                        )}
                      </span>
                      {item.shortcut && <Kbd>{item.shortcut}</Kbd>}
                    </CommandItem>
                  ))}
                </CommandGroup>
              ),
          )}
        </CommandList>
        <p
          role="status"
          className={cn('flex items-center gap-2 px-4 text-muted-foreground', empty && 'pt-2 pb-6')}
        >
          {empty && (
            <>
              <SearchIcon className="size-5" aria-hidden />
              {loading ? t('common.loading') : t('select.noResults')}
            </>
          )}
        </p>
      </Command>
      <div className="hidden border-t border-border px-4 py-2.5 text-sm text-muted-foreground sm:block">
        {footer ?? t('command.hint')}
      </div>
    </AnimatedDialog>
  );
}
