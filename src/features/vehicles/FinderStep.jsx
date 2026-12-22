import { useEffect, useRef, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { ArrowLeftIcon, SearchIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useDebounced } from '@lumen/shared-utils/useDebounced';
import { Button } from '@lumen/ui/components/button';
import { ErrorState } from '@lumen/ui/components/ErrorState';
import { TextField } from '@lumen/ui/components/Field';
import { Skeleton } from '@lumen/ui/components/skeleton';
import { vehicleOptionsQuery } from '../../services/queries.js';
import { filterOptions, isSkippable, keyOf, UNKNOWN } from './finderSteps.js';
import { OptionGrid } from './OptionGrid.jsx';
import { presentOption } from './specs.js';

const SEARCHABLE_FROM = 9;
/** The API returns at most this many records; longer lists are searched on the server. */
const SERVER_LIMIT = 100;
const LISTS = {
  make: ['makes', () => ({})],
  model: ['models', ({ make }) => ({ make: make._id })],
  generation: ['generations', ({ model }) => ({ model: model._id })],
};

/** Options matching the typed text, from the loaded list or, when it was cut off, from the server. */
function useMatches({ id, options = [], engines }, values, text) {
  const { t } = useTranslation();
  const cutOff = options.length >= SERVER_LIMIT && LISTS[id];
  const q = useDebounced(text.trim());
  const [kind, params] = LISTS[id] ?? ['makes', () => ({})];
  const { data } = useQuery({
    ...vehicleOptionsQuery(kind, { ...params(values), q }),
    enabled: Boolean(cutOff && q),
    placeholderData: keepPreviousData,
  });
  const records = cutOff && q ? (data ?? []) : options;
  const shown = records.map((value) => {
    const { title, facts } = presentOption(id, value, t, engines);
    return { key: keyOf(value), title, facts, value, keywords: [title, ...facts].join(' ').toLowerCase() };
  });
  return cutOff && q ? shown : filterOptions(shown, text);
}

/** Puts keyboard focus on the new question after the previous one was answered. */
function useStepFocus(rootRef, enabled, ready) {
  useEffect(() => {
    const root = rootRef.current;
    if (!enabled || !ready || !root) return;
    const current = document.activeElement;
    if (current !== document.body && !current?.closest('[data-finder]')) return;
    const touch = window.matchMedia('(pointer: coarse)').matches;
    const target =
      (!touch && root.querySelector('input')) ||
      root.querySelector('[data-option][aria-current]') ||
      root.querySelector('[data-option]') ||
      root;
    target.focus({ preventScroll: true });
    if (root.getBoundingClientRect().top < 0 || touch) root.scrollIntoView({ block: 'nearest' });
  }, [rootRef, enabled, ready]);
}

/** One question of the configurator. Mount it with the question as key. */
export function FinderStep({
  question,
  values,
  onAnswer,
  onBack,
  moved,
  wide,
  headingLevel: Heading = 'h2',
}) {
  const { t } = useTranslation();
  const [text, setText] = useState('');
  const rootRef = useRef(null);
  const { id, options, value } = question;
  const matches = useMatches(question, values, text);
  const title = t(`finder.question.${id}`);
  useStepFocus(rootRef, moved, Boolean(options));

  return (
    <div ref={rootRef} tabIndex={-1} role="group" aria-label={title} className="scroll-mt-24 outline-none">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3 pb-5">
        {onBack && (
          <Button
            variant="ghost"
            size="icon"
            onClick={onBack}
            aria-label={t('common.back')}
            className="-ml-3"
          >
            <ArrowLeftIcon aria-hidden />
          </Button>
        )}
        <Heading className="grow text-xl leading-tight font-semibold sm:text-2xl">{title}</Heading>
        {id !== 'year' && options?.length >= SEARCHABLE_FROM && (
          <TextField
            label={t('select.searchIn', { name: t(`vehicle.${id}`) })}
            labelHidden
            icon={SearchIcon}
            value={text}
            onChange={(event) => setText(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                if (text.trim() && matches[0]) onAnswer(id, matches[0].value);
              }
              if (event.key === 'ArrowDown') {
                event.preventDefault();
                rootRef.current.querySelector('[data-option]')?.focus();
              }
            }}
            placeholder={t('select.search')}
            autoComplete="off"
            className="w-full sm:w-64"
          />
        )}
      </div>
      {question.failed && <ErrorState onRetry={question.retry} />}
      {!options && !question.failed && (
        <div className="grid gap-x-8 gap-y-3 sm:grid-cols-2" role="status" aria-label={t('common.loading')}>
          {Array.from({ length: 6 }, (_, index) => (
            <Skeleton key={index} className="h-12" />
          ))}
        </div>
      )}
      {options && (
        <OptionGrid
          step={id}
          options={matches}
          selected={keyOf(value)}
          label={title}
          wide={wide}
          onChoose={(choice) => onAnswer(id, choice)}
        />
      )}
      {options && !matches.length && (
        <p role="status" className="text-muted-foreground">
          {t(text ? 'select.noResults' : 'finder.noOptions')}
        </p>
      )}
      {isSkippable(id) && (
        <Button variant="link" className="mt-4" onClick={() => onAnswer(id, UNKNOWN)}>
          {t('vehicle.unknown')}
        </Button>
      )}
    </div>
  );
}
