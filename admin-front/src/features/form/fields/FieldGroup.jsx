import { useId } from 'react';
import { CircleAlertIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';

/**
 * Label, hint and error around several controls that make up one value. Looks like `Field`, but names a
 * group. `children` may be a function that receives `describedBy`; `note` stands across from the label.
 */
export function FieldGroup({ label, hint, error, required, note, children }) {
  const { t } = useTranslation();
  const id = useId();
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined;
  return (
    <div role="group" aria-labelledby={id} className="min-w-0">
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <p id={id} className="text-sm font-medium">
          {label}
          {required && (
            <span className="text-brand-ink" aria-hidden>
              {' *'}
            </span>
          )}
        </p>
        {note}
      </div>
      {typeof children === 'function' ? children({ describedBy }) : children}
      {hint && (
        <p id={`${id}-hint`} className="mt-1.5 text-sm text-muted-foreground">
          {hint}
        </p>
      )}
      {error && (
        <p
          id={`${id}-error`}
          role="alert"
          className="mt-1.5 flex items-start gap-1.5 text-sm font-medium text-danger"
        >
          <CircleAlertIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
          {t(`errors.${error}`, { defaultValue: t('errors.invalid') })}
        </p>
      )}
    </div>
  );
}
