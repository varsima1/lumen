import { cached } from '../../common/cache.js';
import { Translation } from './translation.model.js';

/** Flat `key -> text` map of the administrator overrides for one language. */
export const overridesFor = (lang) =>
  cached(`translations:${lang}`, 60_000, async () => {
    const rows = await Translation.find({ [`value.${lang}`]: { $nin: ['', null] } }).lean();
    return Object.fromEntries(rows.map(({ key, value }) => [key, value[lang]]));
  });
