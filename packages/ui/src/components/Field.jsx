import { useId } from 'react';
import { CheckIcon, CircleAlertIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@lumen/ui/lib/utils';
import { Input } from './input.jsx';
import { Textarea } from './textarea.jsx';

/** Translates an error code. A text that is not a known code reads as a general "check this value". */
const useErrorText = (error) => {
  const { t } = useTranslation();
  return error ? t(`errors.${error}`, { defaultValue: t('errors.invalid') }) : null;
};

function FieldNotes({ id, hint, errorText }) {
  return (
    <>
      {hint && (
        <p id={`${id}-hint`} className="mt-1.5 text-sm text-muted-foreground">
          {hint}
        </p>
      )}
      {errorText && (
        <p
          id={`${id}-error`}
          role="alert"
          className="mt-1.5 flex items-start gap-1.5 text-sm font-medium text-danger"
        >
          <CircleAlertIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
          {errorText}
        </p>
      )}
    </>
  );
}

function useFieldAria({ hint, error, required }) {
  const id = useId();
  return {
    id,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined,
    'aria-required': required || undefined,
  };
}

/**
 * Label, hint and error around one control. `children` is a function that receives `id` and the matching
 * ARIA attributes. `error` is an error code from `errors.*`. `labelHidden` keeps the label for screen readers.
 */
export function Field({ label, labelHidden, hint, error, required, className, children }) {
  const aria = useFieldAria({ hint, error, required });
  const errorText = useErrorText(error);
  return (
    <div data-slot="field" className={cn('min-w-0', className)}>
      {label && (
        <label htmlFor={aria.id} className={cn('mb-1.5 block text-sm font-medium', labelHidden && 'sr-only')}>
          {label}
          {required && (
            <span className="text-brand-ink" aria-hidden>
              {' *'}
            </span>
          )}
        </label>
      )}
      {children(aria)}
      <FieldNotes id={aria.id} hint={hint} errorText={errorText} />
    </div>
  );
}

const labelled = (Control) =>
  function LabelledControl({
    label,
    labelHidden,
    hint,
    error,
    required,
    className,
    inputClassName,
    icon: IconComponent,
    suffix,
    ...props
  }) {
    return (
      <Field {...{ label, labelHidden, hint, error, required, className }}>
        {(aria) => (
          <div className="relative">
            {IconComponent && (
              <IconComponent
                className="pointer-events-none absolute top-3 left-3 size-5 text-muted-foreground"
                strokeWidth={1.75}
                aria-hidden
              />
            )}
            <Control
              {...aria}
              {...props}
              className={cn(IconComponent && 'pl-10', suffix && 'pr-12', inputClassName)}
            />
            {suffix && (
              <span className="absolute inset-y-0 right-0 flex items-center pr-3 text-muted-foreground">
                {suffix}
              </span>
            )}
          </div>
        )}
      </Field>
    );
  };

/** `icon` is a component shown in front, `suffix` a node at the end (unit, button). */
export const TextField = labelled(Input);
export const TextArea = labelled(Textarea);

function ChoiceField({ label, hint, error, className, control, ...props }) {
  const aria = useFieldAria({ hint, error, required: props.required });
  const errorText = useErrorText(error);
  return (
    <div data-slot="field" className={cn('min-w-0', className)}>
      <label className="flex min-h-11 cursor-pointer items-center gap-3 has-disabled:cursor-default has-disabled:opacity-55">
        {control({ ...aria, ...props })}
        <span className="min-w-0 py-1 leading-snug">{label}</span>
      </label>
      <FieldNotes id={aria.id} hint={hint} errorText={errorText} />
    </div>
  );
}

const checkbox = (props) => (
  <span className="relative grid size-5 shrink-0 place-items-center">
    <input
      type="checkbox"
      {...props}
      className="peer col-start-1 row-start-1 size-5 cursor-[inherit] appearance-none rounded-sm border border-input bg-card checked:border-brand checked:bg-brand aria-invalid:border-destructive"
    />
    <CheckIcon
      className="pointer-events-none col-start-1 row-start-1 size-4 text-white opacity-0 peer-checked:opacity-100"
      strokeWidth={3}
      aria-hidden
    />
  </span>
);

const toggle = (props) => (
  <span className="relative inline-flex h-6 w-11 shrink-0">
    <input
      type="checkbox"
      role="switch"
      {...props}
      className="peer size-full cursor-[inherit] appearance-none rounded-full bg-input transition-colors checked:bg-brand"
    />
    <span className="pointer-events-none absolute top-0.5 left-0.5 size-5 rounded-full bg-white transition-transform duration-150 peer-checked:translate-x-5" />
  </span>
);

/** Native inputs, so `register()` and plain `checked`/`onChange(event)` both work. */
export const CheckboxField = (props) => <ChoiceField control={checkbox} {...props} />;
export const SwitchField = (props) => <ChoiceField control={toggle} {...props} />;
