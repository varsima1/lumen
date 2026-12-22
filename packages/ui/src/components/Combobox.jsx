import { useState } from 'react';
import { ChevronDownIcon, XIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@lumen/ui/lib/utils';
import { Field } from './Field.jsx';
import { ResponsivePopover } from './ResponsivePopover.jsx';

const FIELD_KEYS = ['label', 'labelHidden', 'hint', 'error', 'required', 'className'];
const TONES = {
  default: 'border-input bg-card hover:border-foreground aria-expanded:border-foreground',
  onDark: 'border-night-muted bg-night-raised text-white hover:border-white aria-expanded:border-white',
};

/** Splits the props of a selection control into those of its Field and the rest. */
export function splitFieldProps(props) {
  const field = {};
  const rest = {};
  for (const [key, value] of Object.entries(props)) (FIELD_KEYS.includes(key) ? field : rest)[key] = value;
  return { field, rest };
}

/** Open state and typed text of one selection control. */
export function useComboboxState({ onBlur } = {}) {
  const [open, setOpenState] = useState(false);
  const [query, setQuery] = useState('');
  const setOpen = (next) => {
    setOpenState(next);
    if (next) return;
    setQuery('');
    onBlur?.();
  };
  return { open, setOpen, query, setQuery };
}

/**
 * Trigger, clear button and popup shared by the selection controls. The list itself is `children({ sheet })`,
 * normally an `OptionList`. `ref` points to the trigger, so form libraries can focus it.
 */
export function Combobox({
  ref,
  field,
  state,
  children,
  display,
  placeholder,
  onClear,
  disabled,
  tone = 'default',
  icon: IconComponent,
  below,
  tall = true,
  footer,
}) {
  const { t } = useTranslation();
  const { open, setOpen, setQuery } = state;
  const clearable = Boolean(onClear && display && !disabled);

  function onKeyDown(event) {
    if (open || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') setOpen(true);
    else if (event.key.length === 1 && event.key !== ' ') {
      setQuery(event.key);
      setOpen(true);
    } else if ((event.key === 'Delete' || event.key === 'Backspace') && clearable) onClear();
    else return;
    event.preventDefault();
  }

  // The first typed letter is already in the search field; the caret has to follow it.
  function focusSearch(event) {
    const input = event.currentTarget.querySelector('input');
    if (!input) return;
    event.preventDefault();
    input.focus({ preventScroll: true });
    input.setSelectionRange(input.value.length, input.value.length);
  }

  return (
    <Field {...field}>
      {({ 'aria-required': required, ...aria }) => (
        <>
          <div className="relative">
            <ResponsivePopover
              open={open}
              onOpenChange={setOpen}
              title={field.label ?? placeholder}
              tall={tall}
              footer={footer}
              onOpenAutoFocus={focusSearch}
              className="w-(--radix-popover-trigger-width) min-w-60"
              trigger={
                <button
                  {...aria}
                  ref={ref}
                  type="button"
                  role="combobox"
                  aria-haspopup="listbox"
                  aria-expanded={open}
                  aria-required={required}
                  disabled={disabled}
                  onKeyDown={onKeyDown}
                  className={cn(
                    'flex min-h-11 w-full min-w-0 items-center gap-2.5 rounded-md border py-1.5 pr-11 pl-3 text-left leading-snug transition-colors aria-invalid:border-destructive disabled:cursor-default disabled:opacity-55',
                    TONES[tone],
                  )}
                >
                  {IconComponent && (
                    <IconComponent className="size-5 shrink-0 opacity-70" strokeWidth={1.75} aria-hidden />
                  )}
                  <span
                    className={cn(
                      'min-w-0 grow',
                      !display && (tone === 'onDark' ? 'text-night-muted' : 'text-muted-foreground'),
                    )}
                  >
                    {display || placeholder || t('select.placeholder')}
                  </span>
                  {!clearable && (
                    <ChevronDownIcon
                      className={cn(
                        'pointer-events-none absolute right-3 size-5 opacity-70 transition-transform',
                        open && 'rotate-180',
                      )}
                      aria-hidden
                    />
                  )}
                </button>
              }
            >
              {children}
            </ResponsivePopover>
            {clearable && (
              <button
                type="button"
                onClick={onClear}
                aria-label={field.label ? `${t('select.clear')}: ${field.label}` : t('select.clear')}
                className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-md opacity-70 hover:opacity-100"
              >
                <XIcon className="size-4.5" aria-hidden />
              </button>
            )}
          </div>
          {below}
        </>
      )}
    </Field>
  );
}
