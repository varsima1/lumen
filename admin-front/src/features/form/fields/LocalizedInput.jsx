import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@lumen/ui/components/button';
import { Input } from '@lumen/ui/components/input';
import { Textarea } from '@lumen/ui/components/textarea';
import { cn } from '@lumen/ui/lib/utils';
import { LANGUAGES } from '@lumen/shared-contracts/languages';
import { Markdown } from '@/components/Markdown.jsx';
import { useContentLanguages } from '@/features/form/ContentLanguage.jsx';
import { FieldGroup } from './FieldGroup.jsx';

const MARKDOWN_ROWS = 12;

function LanguageControl({ language, single, control, field, label, preview, first, describedBy, invalid }) {
  const { code, short, name } = language;
  const { t } = useTranslation();
  const value = control.value?.[code] ?? '';
  const others = Object.values(control.value ?? {}).some((text) => text?.trim());
  const missing = others && !value.trim();
  const isInput = field.type === 'localized';
  const Control = isInput ? Input : Textarea;
  const rows = field.type === 'markdown' ? (field.rows ?? MARKDOWN_ROWS) : (field.rows ?? 3);
  return (
    <div className="min-w-0">
      {!single && (
        <p className="mb-1 flex items-center justify-between gap-2 text-sm" aria-hidden>
          <span className="type-figure text-muted-foreground">{short}</span>
          {missing && <span className="text-warning">{t('admin.form.notTranslated')}</span>}
        </p>
      )}
      {preview ? (
        <div lang={code} className="min-h-24 border-l-2 border-border pl-4">
          <Markdown>{value}</Markdown>
        </div>
      ) : (
        <Control
          ref={first ? control.ref : undefined}
          name={`${control.name}.${code}`}
          lang={code}
          aria-label={`${label}, ${name}`}
          aria-describedby={describedBy}
          aria-invalid={invalid || undefined}
          rows={isInput ? undefined : rows}
          value={value}
          onBlur={control.onBlur}
          onChange={(event) => control.onChange({ ...control.value, [code]: event.target.value })}
        />
      )}
    </div>
  );
}

/** A text in the languages chosen for the form: one, or all of them side by side where there is room. */
export function LocalizedInput({ control, field, hint, ...shell }) {
  const { t } = useTranslation();
  const codes = useContentLanguages();
  const [preview, setPreview] = useState(false);
  const isMarkdown = field.type === 'markdown';
  const languages = LANGUAGES.filter(({ code }) => codes.includes(code));
  const missing = languages.length === 1 && !control.value?.[codes[0]]?.trim();
  return (
    <FieldGroup
      {...shell}
      hint={hint ?? (isMarkdown ? t('admin.hint.markdown') : undefined)}
      note={
        isMarkdown ? (
          <Button
            variant="link"
            size="sm"
            className="-my-2 px-0"
            aria-pressed={preview}
            onClick={() => setPreview(!preview)}
          >
            {t(preview ? 'admin.form.edit' : 'admin.form.preview')}
          </Button>
        ) : (
          missing &&
          Object.values(control.value ?? {}).some((text) => text?.trim()) && (
            <span className="text-sm text-warning">{t('admin.form.notTranslated')}</span>
          )
        )
      }
    >
      {({ describedBy }) => (
        <div className={cn('grid gap-3', languages.length > 1 && '@xl:grid-cols-3')}>
          {languages.map((language, index) => (
            <LanguageControl
              key={language.code}
              {...{ language, control, field, preview, describedBy }}
              label={shell.label}
              single={languages.length === 1}
              first={index === 0}
              invalid={Boolean(shell.error)}
            />
          ))}
        </div>
      )}
    </FieldGroup>
  );
}
