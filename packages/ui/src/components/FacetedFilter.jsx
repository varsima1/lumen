import { useState } from 'react';
import { ChevronDownIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useStaticOptions } from '@lumen/ui/hooks/useOptions';
import { cn } from '@lumen/ui/lib/utils';
import { Button } from './button.jsx';
import { OptionList } from './OptionList.jsx';
import { ResponsivePopover } from './ResponsivePopover.jsx';

/**
 * Compact filter button with a searchable list. `value` is an array of plain values, `onChange(values)`.
 * With `multiple={false}` one choice closes the list. Options may carry `count`.
 */
export function FacetedFilter({ label, options, value = [], onChange, multiple = true, className }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const list = useStaticOptions(options, query);
  const selected = options.filter((option) => value.includes(option.value));

  function changeOpen(next) {
    setOpen(next);
    if (!next) setQuery('');
  }
  function pick({ value: picked }) {
    if (multiple)
      return onChange(value.includes(picked) ? value.filter((item) => item !== picked) : [...value, picked]);
    onChange(value.includes(picked) ? [] : [picked]);
    return changeOpen(false);
  }
  const clear = (
    <Button
      variant="ghost"
      className="w-full rounded-none"
      onClick={() => {
        onChange([]);
        changeOpen(false);
      }}
    >
      {t('common.clear')}
    </Button>
  );

  return (
    <ResponsivePopover
      open={open}
      onOpenChange={changeOpen}
      title={label}
      tall={options.length > 7}
      className="w-72"
      trigger={
        <Button
          variant="outline"
          aria-expanded={open}
          className={cn(
            'justify-between bg-card px-3 font-medium',
            value.length && 'border-foreground',
            className,
          )}
        >
          <span className="min-w-0 text-left">
            {label}
            {selected.length > 0 && (
              <span className="font-semibold">
                {': '}
                {selected.length === 1 ? selected[0].label : selected.length}
              </span>
            )}
          </span>
          <ChevronDownIcon className="opacity-70" aria-hidden />
        </Button>
      }
    >
      {({ sheet }) => (
        <>
          <OptionList
            {...list}
            label={label}
            query={query}
            onQuery={setQuery}
            searchable={options.length > 7 ? true : 'auto'}
            isSelected={(option) => value.includes(option.value)}
            onPick={pick}
            multiple={multiple}
            sheet={sheet}
          />
          {value.length > 0 && <div className="border-t border-border">{clear}</div>}
        </>
      )}
    </ResponsivePopover>
  );
}
