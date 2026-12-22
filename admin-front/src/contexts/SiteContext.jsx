import { createContext, useContext, useMemo } from 'react';
import { useSuspenseQuery } from '@tanstack/react-query';
import { pickText } from '@lumen/shared-contracts/languages';
import { api } from '@lumen/shared-utils/api';

const SiteContext = createContext(null);

const bootstrapQuery = (lang) => ({
  queryKey: ['bootstrap', lang],
  queryFn: ({ signal }) => api.get('/bootstrap', { lang }, { signal }),
  staleTime: 5 * 60_000,
});

/** Public settings, changed interface texts and the current interface language. */
export function SiteProvider({ lang, children }) {
  const { data } = useSuspenseQuery(bootstrapQuery(lang));
  const value = useMemo(() => ({ ...data, lang, pick: (text) => pickText(text, lang) }), [data, lang]);
  return <SiteContext value={value}>{children}</SiteContext>;
}

export const useSite = () => useContext(SiteContext);
