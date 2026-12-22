import { XIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { StaggeredList } from '@lumen/ui/motion/StaggeredList';

/** Removable summary of the applied filters. */
export function ActiveFilters({ active, onClear }) {
  const { t } = useTranslation();
  if (!active.length) return null;
  return (
    <div className="mb-8 flex flex-wrap items-center gap-x-5 gap-y-1">
      <StaggeredList
        items={active}
        getKey={({ key }) => key}
        aria-label={t('filters.active')}
        className="flex flex-wrap items-center gap-x-5 gap-y-1"
      >
        {({ label, remove }) => (
          <button
            type="button"
            onClick={remove}
            aria-label={t('filters.remove', { name: label })}
            className="group flex min-h-11 items-center gap-1.5 text-left font-medium"
          >
            <span className="underline decoration-border decoration-2 underline-offset-6 group-hover:decoration-brand-ink">
              {label}
            </span>
            <XIcon
              className="size-4 shrink-0 text-muted-foreground group-hover:text-foreground"
              aria-hidden
            />
          </button>
        )}
      </StaggeredList>
      <button
        type="button"
        onClick={onClear}
        className="min-h-11 text-muted-foreground underline-offset-6 hover:text-foreground hover:underline"
      >
        {t('filters.clear')}
      </button>
    </div>
  );
}
