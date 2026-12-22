import { useEffect, useId, useState } from 'react';
import { ChevronDownIcon, SearchIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { CheckboxField, TextField } from '@lumen/ui/components/Field';
import { filterOptions } from '@lumen/ui/hooks/useOptions';
import { useDebounced } from '@lumen/shared-utils/useDebounced';
import { cn } from '@lumen/ui/lib/utils';

const VISIBLE_OPTIONS = 6;
const SEARCH_FROM = 8;

/** Collapsible group. `count` is the number of choices made in it. */
export function FilterGroup({ title, count = 0, open = true, children }) {
  return (
    <details open={open || count > 0} className="group border-t border-border">
      <summary className="flex min-h-13 list-none items-center gap-2 font-semibold [&::-webkit-details-marker]:hidden">
        <span className="min-w-0">{title}</span>
        {count > 0 && <span className="type-figure text-brand-ink">{count}</span>}
        <ChevronDownIcon
          className="ml-auto size-4 shrink-0 text-muted-foreground transition-transform duration-240 group-open:rotate-180"
          aria-hidden
        />
      </summary>
      <div className="pb-4">{children}</div>
    </details>
  );
}

function Option({ option, checked, onToggle }) {
  return (
    <CheckboxField
      checked={checked}
      onChange={() => onToggle(option.value)}
      label={
        <span className="flex items-baseline justify-between gap-3">
          <span className="min-w-0">{option.label}</span>
          <span className={cn('text-sm text-muted-foreground tabular-nums', !option.count && 'opacity-60')}>
            {option.count}
          </span>
        </span>
      }
      className="[&_label>span:last-child]:grow"
    />
  );
}

/** Choices with counts. A long list gets a search field; without a search only its beginning is shown. */
export function OptionChecks({ title, options, selected, onToggle }) {
  const { t } = useTranslation();
  const listId = useId();
  const [all, setAll] = useState(false);
  const [query, setQuery] = useState('');
  const found = filterOptions(options, query);
  const shown =
    all || query
      ? found
      : options.filter((option, index) => index < VISIBLE_OPTIONS || selected.includes(option.value));
  return (
    <>
      {options.length >= SEARCH_FROM && (
        <TextField
          label={t('select.searchIn', { name: title })}
          labelHidden
          type="search"
          icon={SearchIcon}
          placeholder={t('select.search')}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          aria-controls={listId}
          className="mb-2"
        />
      )}
      <div
        id={listId}
        role="group"
        aria-label={title}
        className={cn(
          (all || query) && shown.length > 10 && 'max-h-80 overflow-y-auto overscroll-contain pr-2',
        )}
      >
        {shown.map((option) => (
          <Option
            key={option.value}
            option={option}
            checked={selected.includes(option.value)}
            onToggle={onToggle}
          />
        ))}
      </div>
      {!shown.length && (
        <p role="status" className="py-2 text-sm text-muted-foreground">
          {t('select.noResults')}
        </p>
      )}
      {!query && options.length > shown.length && (
        <button
          type="button"
          onClick={() => setAll(true)}
          className="min-h-11 font-medium underline decoration-brand-ink decoration-2 underline-offset-6"
        >
          {t('filters.showAll', { count: options.length })}
        </button>
      )}
    </>
  );
}

/** Few different numbers, for example volumes, as buttons. Choosing the active one again removes it. */
export function NumberChoice({ title, values, unit, selected, onChange }) {
  return (
    <div role="group" aria-label={title} className="flex flex-wrap gap-2">
      {values.map((value) => (
        <button
          key={value}
          type="button"
          aria-pressed={selected === value}
          onClick={() => onChange(selected === value ? null : value)}
          className="min-h-11 min-w-14 rounded-md border border-input px-3 font-medium tabular-nums transition-colors hover:border-foreground aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:text-background"
        >
          {value}
          {unit && ` ${unit}`}
        </button>
      ))}
    </div>
  );
}

const clean = (text) => text.replace(',', '.').replace(/[^\d.]/g, '');

/** Two limits, applied shortly after typing stops. Limits in the wrong order are swapped. */
export function RangeFields({ title, min, max, value, onApply, unit }) {
  const { t } = useTranslation();
  const [from, to] = value;
  const [draft, setDraft] = useState([from, to]);
  const settled = useDebounced(draft, 600);

  // Limits removed elsewhere (a chip, "clear") also leave the fields.
  useEffect(() => setDraft([from, to]), [from, to]);
  useEffect(() => {
    if (settled[0] === from && settled[1] === to) return;
    const [low, high] = settled;
    onApply(low && high && Number(low) > Number(high) ? [high, low] : [low, high]);
    // Runs only when typing has settled; the applied value then comes back through `value`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settled]);

  const field = (index, label, placeholder) => (
    <TextField
      label={label}
      inputMode="decimal"
      placeholder={String(placeholder)}
      suffix={unit}
      value={draft[index]}
      onChange={(event) =>
        setDraft(draft.map((item, position) => (position === index ? clean(event.target.value) : item)))
      }
      inputClassName="tabular-nums"
    />
  );
  return (
    <div role="group" aria-label={title} className="grid grid-cols-2 gap-3">
      {field(0, t('filters.from'), min)}
      {field(1, t('filters.to'), max)}
    </div>
  );
}
