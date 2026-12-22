import { useId, useState } from 'react';
import { CheckIcon, CircleAlertIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@lumen/ui/lib/utils';
import { Button } from './button.jsx';
import { Command, CommandGroup, CommandInput, CommandItem, CommandList } from './command.jsx';
import { Skeleton } from './skeleton.jsx';

/** Shorter lists need no visible search field; typing still filters them and brings the field up. */
const SEARCH_FROM = 8;
/** The server returns at most this many options, so a full list is probably cut. */
const SERVER_LIMIT = 100;

function Mark({ checked, multiple }) {
  if (!multiple)
    return <CheckIcon className={cn('size-4 text-brand-ink', !checked && 'opacity-0')} aria-hidden />;
  return (
    <span
      aria-hidden
      className={cn(
        'grid size-5 shrink-0 place-items-center rounded-sm border',
        checked ? 'border-brand bg-brand text-white' : 'border-input bg-card',
      )}
    >
      {checked && <CheckIcon className="size-4 text-white!" strokeWidth={3} />}
    </span>
  );
}

function OptionContent({ option }) {
  const { image, icon: IconComponent, label, hint, count } = option;
  return (
    <>
      {image && (
        <img
          src={image.url ?? image}
          alt=""
          loading="lazy"
          className="size-10 shrink-0 rounded-sm bg-stage object-contain p-0.5"
        />
      )}
      {IconComponent && (
        <IconComponent className="size-5 text-muted-foreground" strokeWidth={1.75} aria-hidden />
      )}
      <span className="min-w-0 grow">
        <span className="block">{label}</span>
        {hint && <span className="block text-sm text-muted-foreground">{hint}</span>}
      </span>
      {count !== undefined && (
        <span className="type-figure shrink-0 text-sm text-muted-foreground">{count}</span>
      )}
    </>
  );
}

function groupOptions(options) {
  const groups = new Map();
  for (const option of options) {
    const key = option.group ?? '';
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(option);
  }
  return [...groups];
}

function ListStatus({ loading, options }) {
  const { t } = useTranslation();
  const text = loading
    ? !options.length && t('common.loading')
    : !options.length
      ? t('select.noResults')
      : options.length >= SERVER_LIMIT && t('select.narrow', { count: options.length });
  return (
    <p
      role="status"
      className={cn(
        'px-3 text-sm text-muted-foreground',
        text && 'py-3',
        text && options.length > 0 && 'border-t border-border',
        loading && 'sr-only',
      )}
    >
      {text}
    </p>
  );
}

function LoadError({ onRetry }) {
  const { t } = useTranslation();
  return (
    <div role="alert" className="grid justify-items-start gap-3 p-4">
      <p className="flex items-start gap-2 text-sm">
        <CircleAlertIcon className="size-5 shrink-0 text-danger" aria-hidden />
        {t('select.failed')}
      </p>
      <Button size="sm" variant="outline" onClick={() => onRetry()}>
        {t('common.retry')}
      </Button>
    </div>
  );
}

/**
 * The searchable list shared by every selection control and filter. Options are
 * `{ value, label, hint?, image?, icon?, count?, group?, keywords?, disabled? }`.
 */
export function OptionList({
  label,
  options,
  query,
  onQuery,
  searchable = 'auto',
  loading = false,
  failed = false,
  onRetry,
  isSelected,
  onPick,
  multiple = false,
  sheet = false,
}) {
  const { t } = useTranslation();
  const statusId = useId();
  const [active, setActive] = useState(() => String(options.find(isSelected)?.value ?? ''));
  const showSearch = searchable === 'auto' ? options.length >= SEARCH_FROM || query !== '' : searchable;
  const firstLoad = loading && !options.length;

  return (
    <>
      <Command
        shouldFilter={false}
        loop
        label={t('select.searchIn', { name: label })}
        value={active}
        onValueChange={setActive}
        data-autofocus={sheet || undefined}
        className="h-auto min-h-0 outline-none"
      >
        <div className={showSearch ? undefined : 'sr-only'}>
          <CommandInput
            value={query}
            onValueChange={onQuery}
            placeholder={t('select.search')}
            aria-describedby={statusId}
          />
        </div>
        <CommandList
          hidden={failed}
          label={t('select.options', { name: label })}
          aria-multiselectable={multiple || undefined}
          className={cn('transition-opacity', sheet ? 'max-h-none' : 'max-h-80', loading && 'opacity-60')}
        >
          {groupOptions(failed ? [] : options).map(([heading, items]) => (
            <CommandGroup key={heading} heading={heading || undefined}>
              {items.map((option) => {
                const checked = isSelected(option);
                return (
                  <CommandItem
                    key={option.value}
                    value={String(option.value)}
                    disabled={option.disabled}
                    aria-checked={checked}
                    onSelect={() => onPick(option)}
                    className="gap-3 [&>svg:last-child]:hidden"
                  >
                    {multiple && <Mark checked={checked} multiple />}
                    <OptionContent option={option} />
                    {!multiple && <Mark checked={checked} />}
                  </CommandItem>
                );
              })}
            </CommandGroup>
          ))}
        </CommandList>
        {firstLoad && (
          <div aria-hidden className="space-y-3 p-4">
            {['w-3/4', 'w-1/2', 'w-2/3', 'w-2/5'].map((width) => (
              <Skeleton key={width} className={cn('h-4', width)} />
            ))}
          </div>
        )}
        <div id={statusId}>{!failed && <ListStatus loading={loading} options={options} />}</div>
      </Command>
      {/* Outside Command, which would take Enter away from the button. */}
      {failed && <LoadError onRetry={onRetry} />}
    </>
  );
}
