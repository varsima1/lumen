import { useState } from 'react';
import { XIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Field } from '@lumen/ui/components/Field';

/** Free-form list of short values. Enter, a comma or leaving the field adds the typed text. */
export function TagInput({ value = [], onChange, onBlur, placeholder, ...field }) {
  const { t } = useTranslation();
  const [text, setText] = useState('');

  function commit() {
    const added = text
      .split(/[,;\n]/)
      .map((item) => item.trim())
      .filter((item) => item && !value.includes(item));
    if (added.length) onChange([...value, ...new Set(added)]);
    setText('');
  }
  function onKeyDown(event) {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault();
      commit();
    } else if (event.key === 'Backspace' && !text && value.length) onChange(value.slice(0, -1));
  }

  return (
    <Field {...field}>
      {(aria) => (
        <div className="flex min-h-11 flex-wrap items-center gap-1.5 rounded-md border border-input bg-card px-1.5 py-1 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring">
          {value.map((tag) => (
            <span key={tag} className="flex max-w-full items-center rounded-sm bg-secondary pl-2.5 text-sm">
              <span className="min-w-0 break-all">{tag}</span>
              <button
                type="button"
                onClick={() => onChange(value.filter((item) => item !== tag))}
                aria-label={t('select.remove', { name: tag })}
                className="grid size-8 shrink-0 place-items-center rounded-sm hover:bg-foreground/10 pointer-coarse:size-11"
              >
                <XIcon className="size-4" aria-hidden />
              </button>
            </span>
          ))}
          <input
            {...aria}
            value={text}
            onChange={(event) => setText(event.target.value)}
            onKeyDown={onKeyDown}
            onBlur={() => {
              commit();
              onBlur?.();
            }}
            placeholder={value.length ? '' : placeholder}
            className="min-h-8 min-w-24 grow bg-transparent px-1.5 outline-none placeholder:text-muted-foreground"
          />
        </div>
      )}
    </Field>
  );
}
