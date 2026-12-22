/** Interface texts of the panel: one lazy chunk per language. */
import { LANGUAGE_CODES } from '@lumen/shared-contracts/languages';

const loaders = {
  ka: () => import('@/locales/ka/index.js'),
  en: () => import('@/locales/en/index.js'),
  ru: () => import('@/locales/ru/index.js'),
};
const load = (lang) => loaders[lang]().then((module) => module.default);

export const messagesQuery = (lang) => ({
  queryKey: ['messages', lang],
  queryFn: () => load(lang),
  staleTime: Infinity,
  gcTime: Infinity,
});

/** Every language at once, for the editor of interface texts. */
export const loadAllMessages = async () =>
  Object.fromEntries(await Promise.all(LANGUAGE_CODES.map(async (code) => [code, await load(code)])));
