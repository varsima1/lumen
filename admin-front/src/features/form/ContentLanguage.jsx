import { useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { cn } from '@lumen/ui/lib/utils';
import { LANGUAGE_CODES, LANGUAGES } from '@lumen/shared-contracts/languages';
import { contentLanguageStore } from '@/features/preferences.js';
import { useMeta } from '@/features/useAdmin.js';
import { translationProgress } from './completeness.js';

/** Languages that translated fields show at the moment: one, or all of them side by side. */
export function useContentLanguages() {
  const chosen = contentLanguageStore.use();
  return LANGUAGE_CODES.includes(chosen) ? [chosen] : LANGUAGE_CODES;
}

/** One choice of editing language for every translated field, with the share of finished texts. */
export function ContentLanguageSwitch({ fields }) {
  const { t } = useTranslation();
  const { sectionTypes } = useMeta();
  const progress = translationProgress(fields, useWatch(), sectionTypes);
  const chosen = contentLanguageStore.use();
  const options = [
    ...LANGUAGES.map(({ code, short, name }) => ({ code, short, name, percent: progress[code] })),
    { code: 'all', short: t('admin.form.allLanguages'), name: t('admin.form.sideBySide') },
  ];
  return (
    <div role="group" aria-label={t('admin.form.contentLanguage')} className="flex">
      {options.map(({ code, short, name, percent }) => (
        <button
          key={code}
          type="button"
          aria-pressed={chosen === code}
          title={name}
          onClick={() => contentLanguageStore.set(code)}
          className={cn(
            'type-figure min-h-11 border-b-2 px-2.5 text-left text-sm font-semibold transition-colors sm:px-3',
            chosen === code
              ? 'border-brand-ink'
              : 'border-transparent text-muted-foreground hover:text-foreground',
          )}
        >
          {short}
          <span className="sr-only">, {name}</span>
          {percent !== undefined && (
            <span className={cn('ml-1.5 font-normal', percent < 100 ? 'text-warning' : 'text-muted-foreground')}>
              {percent}%
            </span>
          )}
        </button>
      ))}
    </div>
  );
}
