import { useEffect, useRef, useState } from 'react';
import { SearchIcon, XIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router';
import { Button } from '@lumen/ui/components/button';
import { IconButton } from '@lumen/ui/components/IconButton';
import { cn } from '@lumen/ui/lib/utils';
import { useSite } from '../../contexts/SiteContext.jsx';
import { searchPath } from './links.js';
import { rememberSearch } from './searchHistory.js';

/** Plain search field of a page, filled with the current query. Suggestions live in the search dialog. */
export function SearchBox({ className }) {
  const { t } = useTranslation();
  const { to } = useSite();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const current = params.get('q') ?? '';
  const [text, setText] = useState(current);
  const inputRef = useRef(null);
  useEffect(() => setText(current), [current]);

  function submit(event) {
    event.preventDefault();
    const query = text.trim();
    if (!query) return inputRef.current.focus();
    rememberSearch(query);
    return navigate(searchPath(to, query));
  }
  return (
    <form
      role="search"
      onSubmit={submit}
      className={cn(
        'flex min-h-15 items-center gap-1 rounded-md border border-input bg-card py-1.5 pr-1.5 pl-4 transition-colors focus-within:border-foreground',
        className,
      )}
    >
      <input
        ref={inputRef}
        type="text"
        inputMode="search"
        enterKeyHint="search"
        aria-label={t('search.label')}
        autoComplete="off"
        maxLength={120}
        placeholder={t('search.placeholder')}
        value={text}
        onChange={(event) => setText(event.target.value)}
        className="min-w-0 grow bg-transparent py-2 text-lg text-ellipsis outline-none placeholder:text-muted-foreground"
      />
      {text && (
        <IconButton
          label={t('search.clear')}
          onClick={() => {
            setText('');
            inputRef.current.focus();
          }}
        >
          <XIcon aria-hidden />
        </IconButton>
      )}
      <Button
        type="submit"
        variant="dark"
        className="max-sm:size-11 max-sm:px-0"
        aria-label={t('search.submit')}
      >
        <SearchIcon aria-hidden />
        <span className="max-sm:hidden">{t('search.submit')}</span>
      </Button>
    </form>
  );
}
