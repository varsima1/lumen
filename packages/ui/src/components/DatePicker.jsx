import { useState } from 'react';
import { CalendarIcon, XIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { formatDate } from '@lumen/shared-utils/format';
import { useLumenUi } from '@lumen/ui/contexts/LumenUi';
import { cn } from '@lumen/ui/lib/utils';
import { Calendar } from './Calendar.jsx';
import { splitFieldProps } from './Combobox.jsx';
import { Field } from './Field.jsx';
import { ResponsivePopover } from './ResponsivePopover.jsx';

/**
 * Date field with a calendar. `value` is YYYY-MM-DD or empty, `onChange(iso | null)`. `min`, `max`,
 * `closedDays` and `isClosed` go to `Calendar`. `ref` points to the button.
 */
export function DatePicker({
  ref,
  value,
  onChange,
  onBlur,
  min,
  max,
  closedDays,
  isClosed,
  clearable = false,
  disabled,
  placeholder,
  ...props
}) {
  const { t } = useTranslation();
  const { lang } = useLumenUi();
  const { field } = splitFieldProps(props);
  const [open, setOpenState] = useState(false);
  const setOpen = (next) => {
    setOpenState(next);
    if (!next) onBlur?.();
  };
  const text = value ? formatDate(value, lang) : '';
  return (
    <Field {...field}>
      {({ 'aria-required': _required, ...aria }) => (
        <div className="relative">
          <ResponsivePopover
            open={open}
            onOpenChange={setOpen}
            title={field.label ?? t('calendar.choose')}
            onOpenAutoFocus={(event) => {
              event.preventDefault();
              event.currentTarget.querySelector('[data-autofocus]')?.focus();
            }}
            trigger={
              <button
                {...aria}
                ref={ref}
                type="button"
                disabled={disabled}
                aria-label={field.label && `${field.label}: ${text || t('calendar.choose')}`}
                className="flex min-h-11 w-full items-center gap-2.5 rounded-md border border-input bg-card py-1.5 pr-11 pl-3 text-left leading-snug transition-colors hover:border-foreground aria-expanded:border-foreground aria-invalid:border-destructive disabled:cursor-default disabled:opacity-55"
              >
                <CalendarIcon
                  className="size-5 shrink-0 text-muted-foreground"
                  strokeWidth={1.75}
                  aria-hidden
                />
                <span className={cn('tabular-nums', !text && 'text-muted-foreground')}>
                  {text || placeholder || t('calendar.choose')}
                </span>
              </button>
            }
          >
            {({ sheet }) => (
              <Calendar
                {...{ value, min, max, closedDays, isClosed }}
                onChange={(iso) => {
                  onChange(iso);
                  setOpen(false);
                }}
                className={sheet ? 'mx-auto max-w-md' : undefined}
              />
            )}
          </ResponsivePopover>
          {clearable && value && !disabled && (
            <button
              type="button"
              onClick={() => onChange(null)}
              aria-label={field.label ? `${t('select.clear')}: ${field.label}` : t('select.clear')}
              className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-md opacity-70 hover:opacity-100"
            >
              <XIcon className="size-4.5" aria-hidden />
            </button>
          )}
        </div>
      )}
    </Field>
  );
}
