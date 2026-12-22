export const LANGUAGES = [
  { code: 'ka', name: 'ქართული', short: 'KA', locale: 'ka-GE' },
  { code: 'en', name: 'English', short: 'EN', locale: 'en-GB' },
  { code: 'ru', name: 'Русский', short: 'RU', locale: 'ru-RU' },
];
export const LANGUAGE_CODES = LANGUAGES.map(({ code }) => code);
export const DEFAULT_LANGUAGE = 'ka';
export const localeOf = (code) => LANGUAGES.find((language) => language.code === code)?.locale ?? 'ka-GE';

/** Text in the requested language, falling back to any available translation. */
export function pickText(value, lang) {
  if (value === null || value === undefined) return '';
  if (typeof value !== 'object') return String(value);
  return value[lang] || LANGUAGE_CODES.map((code) => value[code]).find(Boolean) || '';
}

export const slugOf = (entity, lang) =>
  typeof entity.slug === 'string' ? entity.slug : pickText(entity.slug, lang);
