import { useEffect, useMemo } from 'react';
import { useSuspenseQuery } from '@tanstack/react-query';
import { I18nextProvider } from 'react-i18next';
import { Link, Navigate, useLocation } from 'react-router';
import { createI18n } from '@lumen/shared-utils/i18n';
import { ToastProvider } from '@lumen/ui/components/Toast';
import { ConfirmProvider } from '@lumen/ui/contexts/Confirm';
import { LumenUiProvider } from '@lumen/ui/contexts/LumenUi';
import { MotionProvider } from '@lumen/ui/motion/MotionProvider';
import { SiteProvider, useSite } from '../contexts/SiteContext.jsx';
import { PublicLayout } from '../layouts/PublicLayout.jsx';
import { messagesQuery } from '../lib/messages.js';
import { languageFrom } from '../routes/matching.js';

function Localized() {
  const { lang, pick, translations, settings } = useSite();
  const { pathname, search } = useLocation();
  const { data: messages } = useSuspenseQuery(messagesQuery(lang));
  const i18n = useMemo(() => createI18n(lang, messages, translations), [lang, messages, translations]);
  useEffect(() => {
    document.documentElement.lang = lang;
    // Marks the page as interactive, for automated tests and monitoring.
    document.documentElement.dataset.ready = '';
  }, [lang]);
  if (!settings.activeLanguages.includes(lang))
    return <Navigate to={`/${settings.defaultLanguage}${pathname.slice(3)}${search}`} replace />;
  return (
    <I18nextProvider i18n={i18n}>
      <LumenUiProvider lang={lang} pick={pick} linkComponent={Link}>
        <MotionProvider>
          <ToastProvider>
            <ConfirmProvider>
              <PublicLayout />
            </ConfirmProvider>
          </ToastProvider>
        </MotionProvider>
      </LumenUiProvider>
    </I18nextProvider>
  );
}

/** Reads the language from the address and provides everything that depends on it. */
export function LanguageRoot() {
  const { pathname, search } = useLocation();
  const lang = languageFrom(pathname);
  if (!lang) return <Navigate to={`/ka${pathname === '/' ? '' : pathname}${search}`} replace />;
  return (
    <SiteProvider lang={lang}>
      <Localized />
    </SiteProvider>
  );
}
