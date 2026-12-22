/** Splits free text such as "ტოიოტა კამრი 2.5 ჰიბრიდი 2020" into names, a year and engine details. */
import { editDistance, escapeRegex } from '@lumen/server-core/common/text';
import { spellings } from './spelling.js';

const MAX_TERMS = 8;
const FIRST_YEAR = 1950;
const DISPLACEMENT = /^(\d{1,2}\.\d)(\p{L}*)$/u;
const CUBIC = /^(\d{3,5})(?:cc|ccm|cm3|см3|სმ3)$/;
const YEAR = /^(\d{4})(?:г|гг|год|года|წ|წელი|წლის)?$/;
const LITRE = /^(l|л|ლ|litre|liter|литр\p{L}*|ლიტრ\p{L}*)$/u;
const DIESEL_SUFFIX = /^[dдდ]$/;
/** Words around the name of a vehicle that say nothing about which one it is. */
const NOISE = new Set(
  'car auto year engine авто автомобиль машина год года г двигатель მანქანა ავტომობილი წელი წლის წ ძრავი'.split(
    ' ',
  ),
);
/** Engine attributes by the beginning (`starts`) or the whole (`words`) of a word as it sounds. */
const ATTRIBUTES = [
  { path: 'fuel', values: ['petrol'], starts: ['petrol', 'gasolin', 'benzin'], words: ['gas'] },
  { path: 'fuel', values: ['diesel'], starts: ['diesel', 'dizel'] },
  { path: 'fuel', values: ['lpg'], words: ['lpg', 'gas', 'gaz', 'gazi'] },
  { path: 'fuel', values: ['hybrid', 'plugin_hybrid'], starts: ['hibrid', 'gibrid'] },
  { path: 'fuel', values: ['plugin_hybrid'], starts: ['plugin', 'plagin'], words: ['phev'] },
  { path: 'fuel', values: ['electric'], starts: ['elektr'], words: ['ev'] },
  { path: 'transmissions', values: ['automatic'], starts: ['avtomat', 'automat'] },
  { path: 'transmissions', values: ['manual'], starts: ['manual', 'mehanik', 'mekanik'] },
  { path: 'transmissions', values: ['cvt'], starts: ['variator'], words: ['cvt', 'kvt'] },
  { path: 'drivetrains', values: ['awd'], words: ['awd', 'avd', '4wd', '4x4'] },
];
const DIESEL = ATTRIBUTES.filter(({ values }) => values.includes('diesel'));

function attributesOf(forms) {
  return ATTRIBUTES.filter(({ starts = [], words = [] }) =>
    forms.some(
      (form) =>
        words.includes(form) ||
        starts.some(
          (start) =>
            form.startsWith(start) || (form.length >= start.length && editDistance(form, start) <= 1),
        ),
    ),
  );
}
const nameTerm = (text) => {
  const forms = spellings(text);
  return { text, forms, attributes: attributesOf(forms) };
};
/** `2.5` as a word of an engine name, not as a part of `12.5` or `2.55`. */
const displacementTerm = (litres) => ({
  text: litres,
  forms: [],
  attributes: [],
  litres,
  pattern: new RegExp(`(^|[^\\d.])${escapeRegex(litres)}(?!\\d)`, 'i'),
});

function termsOf(word) {
  const [, litres, suffix] = DISPLACEMENT.exec(word) ?? [];
  if (litres) {
    if (DIESEL_SUFFIX.test(suffix))
      return [displacementTerm(litres), { text: suffix, forms: [], attributes: DIESEL }];
    return [
      displacementTerm(litres),
      ...(suffix.length > 1 && !LITRE.test(suffix) ? [nameTerm(suffix)] : []),
    ];
  }
  const [, cubic] = CUBIC.exec(word) ?? [];
  if (cubic) return [displacementTerm((cubic / 1000).toFixed(1))];
  const term = nameTerm(word);
  return term.forms.length ? [term] : [];
}

const yearOf = (word) => {
  const year = Number(YEAR.exec(word)?.[1]);
  return year >= FIRST_YEAR && year <= new Date().getFullYear() + 1 ? year : null;
};

/** `terms` all have to match. A term with a `year` may also be a name, as in "Peugeot 2008". */
export function parseVehicleQuery(q) {
  const words = String(q ?? '')
    .slice(0, 100)
    .toLowerCase()
    .replace(/(\d),(\d)/g, '$1.$2')
    // "X 5" and "C 220 d" are written with and without spaces.
    .replace(/(?<!\S)(\p{L})\s+(?=\d{1,3}(?!\S))/gu, '$1')
    .replace(/(?<=\d{2,3}|\d\.\d)\s+(?=[a-zдდ](?!\S))/g, '')
    .split(/[\s,;()/]+/)
    .filter((word) => word && !NOISE.has(word) && !LITRE.test(word))
    .slice(0, MAX_TERMS);
  return words.flatMap((word) => {
    const year = yearOf(word);
    return year ? [{ ...nameTerm(String(year)), year }] : termsOf(word);
  });
}
