import { Translation } from '@lumen/server-core/modules/translations/translation.model';
import { requireCell } from '../values.js';

export const translations = {
  area: 'translations',
  resource: { name: 'translations', model: Translation },
  required: ['key'],
  columns: ['key', 'ka', 'en', 'ru'],
  key: (row) => row.key,
  find: (row) => Translation.findOne({ key: requireCell(row, 'key') }),
  build: (row, doc) => ({
    key: row.key,
    value: { ka: row.ka || doc?.value?.ka, en: row.en || doc?.value?.en, ru: row.ru || doc?.value?.ru },
  }),
  async *rows() {
    for await (const { key, value } of Translation.find().lean().cursor())
      yield { key, ka: value.ka, en: value.en, ru: value.ru };
  },
};
