/**
 * Searchable selection controls. Options are `{ value, label, hint?, image?, icon?, group?, disabled? }`.
 *  - SearchableSelect  filters a given list
 *  - AsyncSelect       searches on the server while typing
 *  - DependentSelect   an AsyncSelect that waits for a parent value and is cleared when it changes
 *  - MultiSelect       several values, from a list or from the server
 */
import { useState } from 'react';
import { XIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useClearOnParentChange, useRemoteOptions, useStaticOptions } from '@lumen/ui/hooks/useOptions';
import { Button } from './button.jsx';
import { Combobox, splitFieldProps, useComboboxState } from './Combobox.jsx';
import { OptionList } from './OptionList.jsx';

const EMPTY = [];

/** `value` is the plain value; `onChange(value, option)`. */
export function SearchableSelect({
  options,
  value,
  onChange,
  onBlur,
  clearable = true,
  searchable,
  ...props
}) {
  const { field, rest } = splitFieldProps(props);
  const state = useComboboxState({ onBlur });
  const list = useStaticOptions(options, state.query);
  const selected = options.find((option) => option.value === value);
  const pick = (option) => {
    onChange(option.value, option);
    state.setOpen(false);
  };
  return (
    <Combobox
      {...rest}
      field={field}
      state={state}
      display={selected?.label}
      onClear={clearable ? () => onChange(null, null) : undefined}
      tall={options.length > 7}
    >
      {({ sheet }) => (
        <OptionList
          {...list}
          label={field.label ?? rest.placeholder}
          query={state.query}
          onQuery={state.setQuery}
          searchable={searchable ?? (options.length > 7 ? true : 'auto')}
          isSelected={(option) => option.value === value}
          onPick={pick}
          sheet={sheet}
        />
      )}
    </Combobox>
  );
}

/** Keeps the list mounted once opened, so reopening shows the last result at once. */
function useOnceOpened(open) {
  const [opened, setOpened] = useState(open);
  if (open && !opened) setOpened(true);
  return opened;
}

/** `value` is the chosen option object; `onChange(option)`; `load(text, signal)` resolves to options. */
export function AsyncSelect({ queryKey, load, value, onChange, onBlur, clearable = true, ...props }) {
  const { field, rest } = splitFieldProps(props);
  const state = useComboboxState({ onBlur });
  const enabled = useOnceOpened(state.open) && !rest.disabled;
  const list = useRemoteOptions({ queryKey, load, query: state.query, enabled });
  const pick = (option) => {
    onChange(option);
    state.setOpen(false);
  };
  return (
    <Combobox
      {...rest}
      field={field}
      state={state}
      display={value?.label}
      onClear={clearable ? () => onChange(null) : undefined}
    >
      {({ sheet }) => (
        <OptionList
          {...list}
          label={field.label ?? rest.placeholder}
          query={state.query}
          onQuery={state.setQuery}
          searchable
          isSelected={(option) => option.value === value?.value}
          onPick={pick}
          sheet={sheet}
        />
      )}
    </Combobox>
  );
}

/**
 * `parent` is the value it depends on (any JSON value; empty means "not chosen yet"). The value is cleared
 * when the parent changes, unless the owner replaced both at once.
 */
export function DependentSelect({ parent, waitingText, queryKey, disabled, placeholder, ...props }) {
  const { t } = useTranslation();
  const waiting = parent === null || parent === undefined || parent === '';
  useClearOnParentChange(JSON.stringify(parent ?? null), props.value?.value ?? null, () =>
    props.onChange(null),
  );
  return (
    <AsyncSelect
      {...props}
      queryKey={[...queryKey, parent ?? null]}
      disabled={disabled || waiting}
      placeholder={waiting ? (waitingText ?? t('select.waiting')) : placeholder}
    />
  );
}

function Chosen({ value, onRemove, disabled }) {
  const { t } = useTranslation();
  if (!value.length) return null;
  return (
    <ul className="mt-2 flex flex-wrap gap-2">
      {value.map((option) => (
        <li key={option.value} className="flex max-w-full items-center rounded-md bg-secondary pl-3 text-sm">
          <span className="min-w-0 py-1.5">{option.label}</span>
          <button
            type="button"
            onClick={() => onRemove(option)}
            disabled={disabled}
            aria-label={t('select.remove', { name: option.label })}
            className="grid min-h-9 w-9 shrink-0 pointer-coarse:min-h-11 pointer-coarse:w-11 place-items-center self-stretch rounded-md hover:bg-foreground/10"
          >
            <XIcon className="size-4" aria-hidden />
          </button>
        </li>
      ))}
    </ul>
  );
}

/** `value` is an array of option objects. Pass `options` for a fixed list or `load` for the server. */
export function MultiSelect({ options, queryKey = EMPTY, load, value = EMPTY, onChange, onBlur, ...props }) {
  const { t } = useTranslation();
  const { field, rest } = splitFieldProps(props);
  const state = useComboboxState({ onBlur });
  const enabled = useOnceOpened(state.open) && Boolean(load) && !rest.disabled;
  const remote = useRemoteOptions({ queryKey, load, query: state.query, enabled });
  const local = useStaticOptions(options ?? EMPTY, state.query);
  const isSelected = (option) => value.some((item) => item.value === option.value);
  const toggle = (option) =>
    onChange(isSelected(option) ? value.filter((item) => item.value !== option.value) : [...value, option]);
  return (
    <Combobox
      {...rest}
      field={field}
      state={state}
      display={value.length ? t('select.selected', { count: value.length }) : null}
      onClear={() => onChange([])}
      below={<Chosen value={value} onRemove={toggle} disabled={rest.disabled} />}
      footer={
        <Button className="w-full" onClick={() => state.setOpen(false)}>
          {t('common.done')}
        </Button>
      }
    >
      {({ sheet }) => (
        <OptionList
          {...(load ? remote : local)}
          label={field.label ?? rest.placeholder}
          query={state.query}
          onQuery={state.setQuery}
          searchable={load || options.length > 7 ? true : 'auto'}
          isSelected={isSelected}
          onPick={toggle}
          multiple
          sheet={sheet}
        />
      )}
    </Combobox>
  );
}
