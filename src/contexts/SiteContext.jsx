import { createContext, useContext, useMemo } from 'react';
import { useSuspenseQuery } from '@tanstack/react-query';
import { bootstrapQuery } from '../services/queries.js';
import { pickText, slugOf } from '@lumen/shared-contracts/languages';

const SiteContext = createContext(null);

/** Settings, navigation and localisation helpers for the current language. */
export function SiteProvider({ lang, children }) {
  const { data } = useSuspenseQuery(bootstrapQuery(lang));
  const value = useMemo(
    () => ({
      ...data,
      lang,
      pick: (text) => pickText(text, lang),
      /** Localises an internal path. External and in-page links are returned unchanged. */
      to: (path) => (/^\/(?!\/)/.test(path ?? '') ? `/${lang}${path === '/' ? '' : path}` : path),
      linkTo: (section, entity) => `/${lang}/${section}/${slugOf(entity, lang)}`,
    }),
    [data, lang],
  );
  return <SiteContext value={value}>{children}</SiteContext>;
}

export const useSite = () => useContext(SiteContext);
