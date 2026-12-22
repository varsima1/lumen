import { createContext, useContext, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { pickText } from '@lumen/shared-contracts/languages';

const LumenUiContext = createContext(null);

/**
 * What the components need from the application: how to read localised texts, the current language and the
 * link component. Without a provider, texts follow the i18next language and links use React Router.
 */
export function LumenUiProvider({ pick, lang, linkComponent = Link, children }) {
  const value = useMemo(
    () => ({ pick: pick ?? ((text) => pickText(text, lang)), lang, linkComponent }),
    [pick, lang, linkComponent],
  );
  return <LumenUiContext value={value}>{children}</LumenUiContext>;
}

export function useLumenUi() {
  const provided = useContext(LumenUiContext);
  const { i18n } = useTranslation();
  const lang = i18n?.language ?? 'ka';
  return useMemo(
    () => provided ?? { pick: (text) => pickText(text, lang), lang, linkComponent: Link },
    [provided, lang],
  );
}
