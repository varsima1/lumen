import { useTranslation } from 'react-i18next';
import { cn } from '@lumen/ui/lib/utils';
import { ContentLanguageSwitch } from './ContentLanguage.jsx';
import { hasTranslations } from './completeness.js';

/** State of the form, language of its texts and its buttons, always within reach. */
export function SaveBar({ fields, isDirty, hasErrors, isNew, children }) {
  const { t } = useTranslation();
  const status = hasErrors
    ? 'admin.form.checkErrors'
    : isDirty || isNew
      ? 'admin.form.unsaved'
      : 'admin.form.allSaved';
  return (
    <div className="sticky bottom-0 z-20 -mx-4 mt-10 flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-t border-foreground/80 bg-background px-4 py-2 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
      {hasTranslations(fields) && <ContentLanguageSwitch fields={fields} />}
      <div className="ml-auto flex grow flex-wrap items-center justify-end gap-x-4 gap-y-1 max-sm:justify-between">
        <p
          role="status"
          className={cn('text-sm', hasErrors ? 'font-medium text-danger' : 'text-muted-foreground')}
        >
          {t(status)}
        </p>
        {children && <div className="flex gap-2">{children}</div>}
      </div>
    </div>
  );
}
