/** Simple controls. Each receives `{ control, field, label, hint, error, required }` from FormField. */
import { DatePicker } from '@lumen/ui/components/DatePicker';
import { SwitchField, TextArea, TextField } from '@lumen/ui/components/Field';
import { ICONS } from '@lumen/ui/components/Icon';
import { MultiSelect, SearchableSelect } from '@lumen/ui/components/Select';
import { Input } from '@lumen/ui/components/input';
import { PasswordField } from '@/components/PasswordField.jsx';
import { TagInput } from '@/components/TagInput.jsx';
import { useEnums } from '@/features/useAdmin.js';
import { FieldGroup } from './FieldGroup.jsx';

const input = (Component, props) =>
  function BasicInput({ control, field, ...shell }) {
    return (
      <Component
        {...shell}
        {...props}
        placeholder={field.placeholder}
        {...control}
        value={control.value ?? ''}
      />
    );
  };
export const TextInput = input(TextField, { type: 'text' });
export const EmailInput = input(TextField, { type: 'email' });
export const PasswordInput = input(PasswordField, { autoComplete: 'new-password' });
export const NumberInput = input(TextField, {
  type: 'text',
  inputMode: 'decimal',
  inputClassName: 'type-figure',
});
export const DateTimeInput = input(TextField, { type: 'datetime-local' });
export const TimeInput = input(TextField, { type: 'time' });

export function TextAreaInput({ control, field, ...shell }) {
  return <TextArea {...shell} rows={field.rows ?? 4} {...control} value={control.value ?? ''} />;
}

export function DateInput({ control, field: _field, ...shell }) {
  return (
    <DatePicker
      {...shell}
      ref={control.ref}
      value={control.value}
      onBlur={control.onBlur}
      onChange={(iso) => control.onChange(iso ?? '')}
      clearable={!shell.required}
    />
  );
}

export function BooleanInput({ control, label, hint, error }) {
  return (
    <SwitchField
      {...{ label, hint, error }}
      name={control.name}
      ref={control.ref}
      checked={Boolean(control.value)}
      onBlur={control.onBlur}
      onChange={(event) => control.onChange(event.target.checked)}
    />
  );
}

export function SelectInput({ control, field, ...shell }) {
  const { options } = useEnums();
  return (
    <SearchableSelect
      {...shell}
      options={options(field.enum)}
      value={control.value || null}
      onBlur={control.onBlur}
      onChange={(value) => control.onChange(value ?? '')}
      clearable={!field.required}
    />
  );
}

export function MultiSelectInput({ control, field, ...shell }) {
  const options = useEnums().options(field.enum);
  return (
    <MultiSelect
      {...shell}
      options={options}
      value={options.filter(({ value }) => control.value?.includes(value))}
      onBlur={control.onBlur}
      onChange={(chosen) => control.onChange(chosen.map(({ value }) => value))}
    />
  );
}

export function TagsInput({ control, field: _field, ...shell }) {
  return (
    <TagInput {...shell} value={control.value ?? []} onBlur={control.onBlur} onChange={control.onChange} />
  );
}

export function ColorInput({ control, field: _field, ...shell }) {
  return (
    <FieldGroup {...shell}>
      {({ describedBy }) => (
        <div className="flex gap-2">
          <input
            type="color"
            aria-label={shell.label}
            value={/^#[0-9a-f]{6}$/i.test(control.value) ? control.value : '#000000'}
            onChange={control.onChange}
            className="h-11 w-14 shrink-0 cursor-pointer rounded-md border border-input bg-card p-1"
          />
          <Input
            aria-label={`${shell.label}, HEX`}
            aria-describedby={describedBy}
            aria-invalid={shell.error ? true : undefined}
            {...control}
            className="type-figure"
          />
        </div>
      )}
    </FieldGroup>
  );
}

const ICON_OPTIONS = Object.entries(ICONS).map(([value, icon]) => ({ value, label: value, icon }));
export function IconInput({ control, field: _field, ...shell }) {
  return (
    <SearchableSelect
      {...shell}
      options={ICON_OPTIONS}
      value={control.value || null}
      onBlur={control.onBlur}
      onChange={(value) => control.onChange(value ?? '')}
      clearable={false}
    />
  );
}
