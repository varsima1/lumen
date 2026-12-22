import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@lumen/ui/lib/utils';
import { answerText } from './specs.js';

/**
 * Collected answers as one line, in order. Every part is a button that reopens its question; `current` is
 * the question being asked now.
 */
export function SpecLine({ steps, current, onEdit, className }) {
  const { t } = useTranslation();
  const ref = useRef(null);
  const count = steps.length;

  // On a narrow screen the line scrolls sideways; the newest part stays in view.
  useEffect(() => {
    if (!current) return;
    ref.current?.scrollTo({ left: ref.current.scrollWidth, behavior: 'smooth' });
  }, [count, current]);

  if (!count) return null;
  return (
    <ol
      ref={ref}
      aria-label={t('finder.chosen')}
      className={cn('no-scrollbar flex overflow-x-auto border-y border-border', className)}
    >
      {steps.map(({ id, value }, index) => (
        <li key={id} className="shrink-0 border-r border-border last:border-r-0">
          <button
            type="button"
            onClick={() => onEdit(id)}
            className={cn(
              'group relative flex min-h-16 flex-col justify-center px-4 py-2 text-left  -outline-offset-2 transition-colors hover:bg-muted sm:px-5',
              !index && 'pl-0 sm:pl-0',
            )}
          >
            <span className="text-sm text-muted-foreground">{t(`vehicle.${id}`)}</span>
            <span className="leading-tight font-semibold whitespace-nowrap underline decoration-transparent decoration-2 underline-offset-4 group-hover:decoration-brand-ink">
              {answerText(id, value, t)}
            </span>
            <span className="sr-only">{t('garage.change')}</span>
          </button>
        </li>
      ))}
      {current && (
        <li aria-hidden className="relative flex min-h-16 shrink-0 flex-col justify-center px-4 py-2 sm:px-5">
          <span className="text-sm text-muted-foreground">{t(`vehicle.${current}`)}</span>
          <span className="mt-2 h-1 w-10 -skew-x-[14deg] bg-brand" />
        </li>
      )}
    </ol>
  );
}
