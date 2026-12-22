/** Compares vehicle names across alphabets: "Mercedes", "Мерседес" and "მერსედესი" sound the same. */
import { editDistance, normalizeCode, stem, transliterate } from '@lumen/server-core/common/text';

/** Cyrillic letters that look like Latin ones, as typed in "Х5" or "Е90". */
const LOOKALIKES = {
  а: 'a',
  в: 'b',
  е: 'e',
  к: 'k',
  м: 'm',
  н: 'h',
  о: 'o',
  р: 'p',
  с: 'c',
  т: 't',
  у: 'y',
  х: 'x',
};
/** Reduces a Latin or transliterated word to how it sounds. The order matters. */
const SOUNDS = [
  [/ph/g, 'f'],
  [/th/g, 't'],
  [/kh/g, 'h'],
  [/gh/g, 'g'],
  [/d?zh/g, 'j'],
  [/sch/g, 'sh'],
  [/ck/g, 'k'],
  [/c(?=[eiy])/g, 's'],
  [/c(?!h)/g, 'k'],
  [/ts/g, 'z'],
  [/q/g, 'k'],
  [/x/g, 'ks'],
  [/w/g, 'v'],
  [/y/g, 'i'],
  [/ee/g, 'i'],
  [/(.)\1+/g, '$1'],
];
export const EXACT = 3;
const PREFIX = 1;
const SIMILAR = 0.5;

const plain = (text) =>
  normalizeCode(
    String(text ?? '')
      .toLowerCase()
      .replaceAll('ё', 'е')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, ''),
  );
const latin = (word) => transliterate(word.replaceAll('ფ', 'f'));
/** Short words and codes such as "C5" or "Q5" have to match letter by letter. */
const sound = (word) =>
  word.length < 3 || /\d/.test(word)
    ? word
    : SOUNDS.reduce((text, [pattern, replacement]) => text.replace(pattern, replacement), word);

/** Every spelling a query word may stand for. */
export function spellings(text) {
  const word = plain(text);
  const isLatin = /^[a-z0-9]*$/.test(word);
  const forms = [word, latin(word), sound(latin(word))];
  if (!isLatin) {
    // Endings such as the Georgian nominative "-ი" are not part of the name.
    forms.push(sound(latin(stem(word))));
    if (/\d/.test(word)) forms.push([...word].map((letter) => LOOKALIKES[letter] ?? letter).join(''));
  }
  return [...new Set(forms)].filter(Boolean);
}

/** Words of the names and the joined names, so that "3series", "x5" and "330i" are all found. */
export const wordsOf = (...names) => [
  ...new Set(
    names
      .flatMap((name) => [name, ...String(name ?? '').split(/[\s\-/()]+/)])
      .map((name) => latin(plain(name)))
      .flatMap((word) => [word, sound(word)])
      .filter(Boolean),
  ),
];

const letters = (word) => [...word].sort().join('');
/** Codes are never corrected: "G21" is another car than "G20", not a misspelling. */
function isSimilar(form, word) {
  if (/[^a-z]/.test(form + word) || form.length < 3 || word.length < 3) return false;
  if (form.length === 3) return word.length === 3 && letters(form) === letters(word);
  if (Math.abs(form.length - word.length) > 2) return false;
  const distance = editDistance(form, word);
  return distance <= 1 || (distance === 2 && form.length >= 6 && form[0] === word[0]);
}

/** How well a query word matches: exact word, beginning of a word, similar spelling or not at all. */
export function wordScore(forms, words, { similar = false } = {}) {
  if (forms.some((form) => words.includes(form))) return EXACT;
  if (forms.some((form) => form.length >= 2 && words.some((word) => word.startsWith(form)))) return PREFIX;
  return similar && forms.some((form) => words.some((word) => isSimilar(form, word))) ? SIMILAR : 0;
}
