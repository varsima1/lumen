/** Interface texts are one lazy chunk per language. */
const loaders = {
  ka: () => import('@lumen/shared-contracts/locales/ka/index.js'),
  en: () => import('@lumen/shared-contracts/locales/en/index.js'),
  ru: () => import('@lumen/shared-contracts/locales/ru/index.js'),
};

export const MESSAGES_KEY = 'messages';
export const messagesQuery = (lang) => ({
  queryKey: [MESSAGES_KEY, lang],
  queryFn: () => loaders[lang]().then((module) => module.default),
  staleTime: Infinity,
  gcTime: Infinity,
});
