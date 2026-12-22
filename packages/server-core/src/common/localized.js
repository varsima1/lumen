import { LANGUAGE_CODES } from '@lumen/shared-contracts/languages';
import { Schema } from 'mongoose';

export const LANGUAGES = LANGUAGE_CODES;

/** Sub-document holding one string per supported language. */
export function localized({ required = false, maxlength = 500 } = {}) {
  const field = () => ({ type: String, trim: true, maxlength, default: '' });
  const type = new Schema(Object.fromEntries(LANGUAGES.map((lang) => [lang, field()])), { _id: false });
  return {
    type,
    default: () => ({}),
    ...(required && {
      validate: { validator: (value) => LANGUAGES.some((lang) => value?.[lang]), message: 'required' },
    }),
  };
}

export const localizedText = (options = {}) => localized({ maxlength: 60000, ...options });

/** First available translation, preferring the requested language. */
export function pickText(value, lang = 'ka') {
  if (!value) return '';
  return value[lang] || LANGUAGES.map((code) => value[code]).find(Boolean) || '';
}

export const seoFields = () => ({
  title: localized({ maxlength: 200 }),
  description: localized({ maxlength: 400 }),
  noindex: { type: Boolean, default: false },
});
