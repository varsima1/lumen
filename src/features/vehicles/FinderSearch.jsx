import { useEffect, useRef, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { SearchIcon, XIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useDebounced } from '@lumen/shared-utils/useDebounced';
import { Button } from '@lumen/ui/components/button';
import { IconButton } from '@lumen/ui/components/IconButton';
import { cn } from '@lumen/ui/lib/utils';
import { vehicleOptionsQuery } from '../../services/queries.js';
import { Highlight } from '../search/Highlight.jsx';
import { displacement, generationName, power, yearRange } from './specs.js';

const LIMIT = 12;
const MIN_LENGTH = 2;

/** Catalogued variants for a text such as "BMW X5 2020", with the keyboard position in the list. */
export function useVehicleSearch(onChoose) {
  const [text, setText] = useState('');
  const [active, setActive] = useState(0);
  const q = useDebounced(text.trim());
  const enabled = q.length >= MIN_LENGTH;
  const { data, isFetching, isError } = useQuery({
    ...vehicleOptionsQuery('search', { q, limit: LIMIT }),
    enabled,
    placeholderData: keepPreviousData,
  });
  const isOpen = text.trim().length >= MIN_LENGTH;
  const hits = isOpen && enabled ? (data ?? []) : [];
  const position = Math.min(active, Math.max(hits.length - 1, 0));
  const change = (next) => {
    setText(next);
    setActive(0);
  };
  return {
    text,
    change,
    isOpen,
    hits,
    isError,
    isWaiting: isFetching || q !== text.trim(),
    terms: q.split(/\s+/),
    active: position,
    setActive,
    choose(hit) {
      if (!hit) return;
      change('');
      onChoose(hit);
    },
  };
}

/** The one-line entrance to the finder. The results are rendered by `SearchResults` with the same `listId`. */
export function FinderSearch({ search, listId, label, className, inputRef, children, ...inputProps }) {
  const { t } = useTranslation();
  const own = useRef(null);
  const ref = inputRef ?? own;
  const { text, change, isOpen, hits, active, setActive, choose } = search;

  function onKeyDown(event) {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step && hits.length) {
      event.preventDefault();
      setActive((active + step + hits.length) % hits.length);
    } else if (event.key === 'Enter') {
      // Never submits a form this field may be shown in.
      event.preventDefault();
      if (!search.isWaiting) choose(hits[active]);
    } else if (event.key === 'Escape' && text) {
      event.preventDefault();
      event.stopPropagation();
      change('');
    }
  }

  return (
    <div
      className={cn(
        'flex min-h-14 items-center gap-1 rounded-md border border-input bg-card pr-1.5 pl-4 text-foreground transition-colors focus-within:border-foreground',
        className,
      )}
    >
      <SearchIcon className="size-5 shrink-0 text-muted-foreground" strokeWidth={1.75} aria-hidden />
      <input
        ref={ref}
        type="text"
        role="combobox"
        inputMode="search"
        enterKeyHint="search"
        aria-label={label ?? t('finder.search.label')}
        aria-expanded={isOpen && hits.length > 0}
        aria-controls={isOpen && hits.length ? listId : undefined}
        aria-autocomplete="list"
        aria-activedescendant={isOpen && hits.length ? `${listId}-${active}` : undefined}
        autoComplete="off"
        spellCheck={false}
        maxLength={80}
        placeholder={t('finder.search.placeholder')}
        value={text}
        onChange={(event) => change(event.target.value)}
        onKeyDown={onKeyDown}
        className="min-w-0 grow bg-transparent px-2.5 py-3 text-lg text-ellipsis outline-none placeholder:text-muted-foreground"
        {...inputProps}
      />
      {text && (
        <IconButton
          label={t('search.clear')}
          onClick={() => {
            change('');
            ref.current.focus();
          }}
        >
          <XIcon aria-hidden />
        </IconButton>
      )}
      {children}
    </div>
  );
}

function Hit({ hit, terms }) {
  const { t } = useTranslation();
  const { make, model, generation, engine, year } = hit;
  return (
    <>
      <span className="min-w-0">
        <span className="block text-lg leading-snug font-semibold">
          <Highlight text={`${make.name} ${model.name}`} terms={terms} />
        </span>
        <span className="text-muted-foreground">
          <Highlight text={generationName(generation)} terms={terms} />, {year ?? yearRange(generation, t)}
        </span>
      </span>
      {engine && (
        <span className="min-w-0 sm:text-right">
          <span className="block font-semibold">
            <Highlight text={engine.name} terms={terms} />
          </span>
          <span className="text-muted-foreground tabular-nums">
            {[t(`fuel.${engine.fuel}`), displacement(engine, t), power(engine, t)].filter(Boolean).join(', ')}
          </span>
        </span>
      )}
    </>
  );
}

export function SearchResults({ search, listId, onStepByStep }) {
  const { t } = useTranslation();
  const { hits, active, setActive, choose, isWaiting, isError, terms, text } = search;
  const listRef = useRef(null);
  useEffect(() => {
    listRef.current?.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  if (!hits.length)
    return (
      <div role="status" className="space-y-4 py-2">
        <p className="text-lg font-semibold">
          {isError
            ? t('finder.search.failed')
            : isWaiting
              ? t('common.loading')
              : t('finder.search.none', { q: text.trim() })}
        </p>
        {!isWaiting && (
          <>
            <p className="max-w-prose text-muted-foreground">{t('finder.search.noneText')}</p>
            <Button variant="outline" onClick={onStepByStep}>
              {t('finder.search.stepByStep')}
            </Button>
          </>
        )}
      </div>
    );
  return (
    <ul
      ref={listRef}
      id={listId}
      role="listbox"
      aria-label={t('finder.search.results')}
      className="border-t border-border"
    >
      {hits.map((hit, index) => (
        <li
          key={`${hit.generation._id}-${hit.engine?._id}`}
          id={`${listId}-${index}`}
          role="option"
          aria-selected={index === active}
          onPointerMove={() => index !== active && setActive(index)}
          onClick={() => choose(hit)}
          className="relative grid cursor-pointer gap-x-6 gap-y-1 border-b border-border px-3 py-3 before:absolute before:top-4 before:left-0 before:h-5 before:w-1 before:-skew-x-[14deg] aria-selected:bg-muted aria-selected:before:bg-brand sm:grid-cols-[1fr_1.2fr] sm:px-4"
        >
          <Hit hit={hit} terms={terms} />
        </li>
      ))}
    </ul>
  );
}
