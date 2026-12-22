/** Cell parsing helpers. Each throws a RowError naming the offending column. */
import { LANGUAGES } from '@lumen/server-core/common/localized';

export class RowError extends Error {
  constructor(code, column, value) {
    super(code);
    Object.assign(this, { code, column, value });
  }
}

export const splitList = (cell) =>
  cell
    ? cell
        .split(/[;|\n]/)
        .map((item) => item.trim())
        .filter(Boolean)
    : undefined;

export function requireCell(row, column) {
  if (!row[column]) throw new RowError('required', column);
  return row[column];
}

export function numberCell(row, column, { integer = false } = {}) {
  if (!row[column]) return undefined;
  const value = Number(row[column].replace(/\s/g, '').replace(',', '.'));
  if (!Number.isFinite(value) || value < 0 || (integer && !Number.isInteger(value)))
    throw new RowError('invalid_number', column, row[column]);
  return value;
}

/** Prices are entered in lari. A single dash clears the stored value. */
export function priceCell(row, column) {
  if (row[column] === '-') return null;
  const value = numberCell(row, column);
  return value === undefined ? undefined : Math.round(value * 100);
}

export function dateCell(row, column) {
  if (!row[column]) return undefined;
  const value = new Date(row[column]);
  if (Number.isNaN(value.getTime())) throw new RowError('invalid_date', column, row[column]);
  return value;
}
export const dateOut = (value) => value?.toISOString().slice(0, 10) ?? '';

export function enumCell(row, column, allowed) {
  if (!row[column]) return undefined;
  const value = row[column].toLowerCase();
  if (!allowed.includes(value)) throw new RowError('invalid', column, row[column]);
  return value;
}

export const enumListCell = (row, column, allowed) =>
  splitList(row[column])?.map((item) => enumCell({ [column]: item }, column, allowed));

/** Reads `<prefix>_ka|_en|_ru`; empty cells keep the existing translation. */
export function localizedCells(row, prefix, existing) {
  const provided = Object.fromEntries(
    LANGUAGES.map((lang) => [lang, row[`${prefix}_${lang}`]]).filter(([, value]) => value),
  );
  return Object.keys(provided).length ? { ...plain(existing), ...provided } : undefined;
}
const plain = (value) => (value ? { ka: value.ka, en: value.en, ru: value.ru } : {});

export const localizedColumns = (prefix) => LANGUAGES.map((lang) => `${prefix}_${lang}`);
export const localizedOut = (prefix, value) =>
  Object.fromEntries(LANGUAGES.map((lang) => [`${prefix}_${lang}`, value?.[lang] ?? '']));
export const priceOut = (tetri) => (tetri == null ? '' : (tetri / 100).toFixed(2));
