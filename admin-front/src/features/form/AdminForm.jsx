import { useCallback, useMemo } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Panel } from '@/components/Panel.jsx';
import { cn } from '@lumen/ui/lib/utils';
import { FormField } from './FormField.jsx';
import { SaveBar } from './SaveBar.jsx';
import { SectionNav, sectionId } from './SectionNav.jsx';
import { changedRecord, readFields, writeFields } from './fieldTypes.js';
import { useUnsavedGuard } from './useUnsavedGuard.js';

function FormSection({ section, aside }) {
  const { t } = useTranslation();
  return (
    <div id={sectionId(section)} className="@container scroll-mt-32">
      <Panel
        title={t(`admin.formSection.${section.title}`)}
        text={section.text && t(`admin.formText.${section.text}`)}
      >
        <div className={cn('grid gap-5', !aside && '@md:grid-cols-2')}>
          {section.fields.map((field) => (
            <FormField key={field.name} field={field} />
          ))}
        </div>
      </Panel>
    </div>
  );
}

/** Puts server errors at their fields and moves to the first. Returns false when none belongs here. */
function showServerErrors(form, fields = {}) {
  const known = new Set(Object.keys(form.getValues()));
  const matched = Object.entries(fields).filter(([path]) => known.has(path.split('.')[0]));
  matched.forEach(([path, code], index) =>
    form.setError(path, { type: 'server', message: code }, { shouldFocus: index === 0 }),
  );
  return matched.length > 0;
}

/**
 * Form generated from section definitions.
 *
 * `onSave(data, { action, showErrors, release })`: `data` has only the changed properties when `record`
 * already exists; `showErrors(fields)` places server errors; `release()` lets the page navigate away.
 * `actions({ save, isDirty })` renders the buttons of the save bar. `plain` leaves out the navigation
 * between sections, for short forms and dialogs.
 */
export function AdminForm({ sections, record, onSave, actions, before, after, readOnly = false, plain = false }) {
  const fields = useMemo(() => sections.flatMap((section) => section.fields), [sections]);
  const initial = useMemo(() => readFields(fields, record), [fields, record]);
  const form = useForm({ values: initial, shouldFocusError: true });
  const { isDirty, errors } = form.formState;
  const release = useUnsavedGuard(isDirty && !readOnly);
  const isNew = !record?._id;

  const save = useCallback(
    (action) => {
      // Messages from the server belong to no registered rule and would block the next attempt.
      form.clearErrors();
      return form.handleSubmit((values) =>
        onSave(isNew ? writeFields(fields, values) : changedRecord(fields, values, initial), {
          action,
          release,
          showErrors: (errorFields) => showServerErrors(form, errorFields),
        }),
      )();
    },
    [form, fields, initial, isNew, onSave, release],
  );
  const main = sections.filter((section) => !section.aside);
  const aside = sections.filter((section) => section.aside);
  const navigable = !plain && main.length > 2;

  return (
    <FormProvider {...form}>
      <form
        noValidate
        className="@container"
        onSubmit={(event) => {
          event.preventDefault();
          event.stopPropagation();
          save();
        }}
      >
        <div
          className={cn(
            'grid items-start gap-x-10 gap-y-8',
            navigable && '@5xl:grid-cols-[10.5rem_minmax(0,1fr)]',
          )}
        >
          {navigable && <SectionNav sections={main} />}
          <fieldset
            disabled={readOnly}
            className={cn(
              'grid min-w-0 items-start gap-x-10 gap-y-10',
              aside.length > 0 && main.length > 0 && '@3xl:grid-cols-[minmax(0,1fr)_17rem]',
            )}
          >
            <div className="min-w-0 space-y-10">
              {before}
              {main.map((section) => (
                <FormSection key={section.title} section={section} />
              ))}
              {after}
            </div>
            {aside.length > 0 && (
              <div className="min-w-0 space-y-8">
                {aside.map((section) => (
                  <FormSection key={section.title} section={section} aside />
                ))}
              </div>
            )}
          </fieldset>
        </div>
        {!readOnly && (
          <SaveBar {...{ fields, isDirty, isNew }} hasErrors={Object.keys(errors).length > 0}>
            {actions({ save, isDirty })}
          </SaveBar>
        )}
      </form>
    </FormProvider>
  );
}
