import { createContext, lazy, Suspense, useContext, useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { SearchIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { IconButton } from '@lumen/ui/components/IconButton';
import { useCommandHotkey } from '@lumen/ui/components/CommandMenu';
import { emptySuggestionsQuery } from './useSuggestions.js';

const SearchDialogContext = createContext({ open: () => {}, prepare: () => {} });
export const useSearchDialog = () => useContext(SearchDialogContext);

const loadPalette = () => import('./SearchPalette.jsx');
const SearchPalette = lazy(loadPalette);

const isTyping = (target) => target.isContentEditable || /^(input|textarea|select)$/i.test(target.tagName);

/** Opens the search with "/", unless the visitor is typing or another dialog is open. */
function useSlashHotkey(onOpen) {
  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return;
      if (isTyping(event.target) || document.querySelector('[role=dialog]')) return;
      event.preventDefault();
      onOpen();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onOpen]);
}

/** Holds the one search dialog of the site. Its code is loaded when somebody turns to it. */
export function SearchDialogProvider({ children }) {
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const [wasOpened, setWasOpened] = useState(false);
  const value = useMemo(
    () => ({
      open() {
        setWasOpened(true);
        setIsOpen(true);
      },
      prepare() {
        loadPalette();
        queryClient.prefetchQuery(emptySuggestionsQuery());
      },
    }),
    [queryClient],
  );
  useCommandHotkey(value.open);
  useSlashHotkey(value.open);
  return (
    <SearchDialogContext value={value}>
      {children}
      {wasOpened && (
        <Suspense>
          <SearchPalette open={isOpen} onClose={() => setIsOpen(false)} />
        </Suspense>
      )}
    </SearchDialogContext>
  );
}

/** Header button that opens the search. */
export function SearchTrigger({ className }) {
  const { t } = useTranslation();
  const { open, prepare } = useSearchDialog();
  return (
    <IconButton
      label={t('search.open')}
      aria-haspopup="dialog"
      aria-keyshortcuts="Control+K Meta+K /"
      onClick={open}
      onPointerEnter={prepare}
      onFocus={prepare}
      className={className}
    >
      <SearchIcon strokeWidth={1.75} aria-hidden />
    </IconButton>
  );
}
