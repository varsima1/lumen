import { SearchIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@lumen/ui/lib/utils';
import { useSearchDialog } from '../../features/search/SearchDialog.jsx';

/** Looks like a search field on wide screens, but opens the search dialog, where typing happens. */
export function SearchField({ className }) {
  const { t } = useTranslation();
  const { open, prepare } = useSearchDialog();
  return (
    <button
      type="button"
      aria-label={`${t('search.placeholderShort')}: ${t('search.open')}`}
      aria-haspopup="dialog"
      aria-keyshortcuts="Control+K Meta+K /"
      onClick={open}
      onPointerEnter={prepare}
      onFocus={prepare}
      className={cn(
        'search-field h-11 w-56 items-center gap-3 rounded-sm border border-border px-3.5 text-left text-muted-foreground transition-colors hover:border-input hover:text-foreground 2xl:w-72',
        className,
      )}
    >
      <SearchIcon className="size-4.5 shrink-0" strokeWidth={1.75} aria-hidden />
      <span className="truncate">{t('search.placeholderShort')}</span>
    </button>
  );
}
