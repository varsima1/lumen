import { useEffect, useMemo } from 'react';
import { useSuspenseQuery } from '@tanstack/react-query';
import { I18nextProvider } from 'react-i18next';
import { createI18n } from '@lumen/shared-utils/i18n';
import { SiteProvider, useSite } from '@/contexts/SiteContext.jsx';
import { languageStore } from '@/features/preferences.js';
import { messagesQuery } from '@/lib/messages.js';

function applyAppearance(lang, { colors, design }) {
  const root = document.documentElement;
  root.lang = lang;
  root.dataset.ready = '';
  root.dataset.radius = design.radius;
  root.dataset.headings = design.headings;
  root.style.setProperty('--brand', colors.primary);
  root.style.setProperty('--brand-dark', colors.primaryDark);
}

function Messages({ children }) {
  const { lang, translations, settings } = useSite();
  const { data: messages } = useSuspenseQuery(messagesQuery(lang));
  const i18n = useMemo(() => createI18n(lang, messages, translations), [lang, messages, translations]);
  useEffect(() => applyAppearance(lang, settings), [lang, settings]);
  return <I18nextProvider i18n={i18n}>{children}</I18nextProvider>;
}

/** Site settings and interface texts in the chosen language. */
export function Localized({ children }) {
  return (
    <SiteProvider lang={languageStore.use() || document.documentElement.lang || 'ka'}>
      <Messages>{children}</Messages>
    </SiteProvider>
  );
}
