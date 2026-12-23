import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';

/** Expands `{ "nav.home": "..." }` overrides into the nested structure i18next expects. */
export function nest(flat) {
  const result = {};
  for (const [key, value] of Object.entries(flat ?? {})) {
    const path = key.split('.');
    const last = path.pop();
    let target = result;
    for (const part of path) target = target[part] = typeof target[part] === 'object' ? target[part] : {};
    target[last] = value;
  }
  return result;
}

/** A fresh instance per request on the server, one instance in the browser. */
export function createI18n(lang, messages, overrides) {
  const instance = i18next.createInstance();
  const hasOverrides = Object.keys(overrides ?? {}).length > 0;
  instance.use(initReactI18next).init({
    lng: lang,
    fallbackLng: false,
    initAsync: false,
    // Overrides are merged into this object. The bundled texts are shared by every request of the server.
    resources: { [lang]: { translation: hasOverrides ? structuredClone(messages) : messages } },
    interpolation: { escapeValue: false },
    returnNull: false,
  });
  if (hasOverrides) instance.addResourceBundle(lang, 'translation', nest(overrides), true, true);
  return instance;
}
