import { useEffect, useMemo, useRef } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useDebounced } from '@lumen/shared-utils/useDebounced';

const normalize = (text) => String(text).toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '');

/** Options whose label or hint contains every typed word, in any order. */
export function filterOptions(options, query) {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  if (!words.length) return options;
  return options.filter((option) => {
    const text = normalize(`${option.label} ${option.hint ?? ''} ${option.keywords ?? ''}`);
    return words.every((word) => text.includes(word));
  });
}

export function useStaticOptions(options, query) {
  return { options: useMemo(() => filterOptions(options, query), [options, query]) };
}

/**
 * Options from the server for the typed text. Typing is debounced, and an outdated request is cancelled
 * through the `signal` given to `load(text, signal)`.
 */
export function useRemoteOptions({ queryKey, load, query, enabled }) {
  const text = useDebounced(query.trim());
  const result = useQuery({
    queryKey: ['options', ...queryKey, text],
    queryFn: ({ signal }) => load(text, signal),
    enabled,
    placeholderData: keepPreviousData,
  });
  return {
    options: result.data ?? [],
    loading: enabled && (result.isFetching || text !== query.trim()),
    failed: result.isError && !result.isFetching,
    onRetry: result.refetch,
  };
}

/** Runs `clear` when the parent value changes and the owner has not already replaced the dependent value. */
export function useClearOnParentChange(parentKey, valueKey, clear) {
  const previous = useRef({ parentKey, valueKey });
  useEffect(() => {
    const before = previous.current;
    previous.current = { parentKey, valueKey };
    if (before.parentKey !== parentKey && valueKey !== null && before.valueKey === valueKey) clear();
  });
}
