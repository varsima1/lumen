/** Text normalisation shared by slugs, search indexing and search queries. */
const GEORGIAN = {
  ა: 'a',
  ბ: 'b',
  გ: 'g',
  დ: 'd',
  ე: 'e',
  ვ: 'v',
  ზ: 'z',
  თ: 't',
  ი: 'i',
  კ: 'k',
  ლ: 'l',
  მ: 'm',
  ნ: 'n',
  ო: 'o',
  პ: 'p',
  ჟ: 'zh',
  რ: 'r',
  ს: 's',
  ტ: 't',
  უ: 'u',
  ფ: 'p',
  ქ: 'k',
  ღ: 'gh',
  ყ: 'q',
  შ: 'sh',
  ჩ: 'ch',
  ც: 'ts',
  ძ: 'dz',
  წ: 'ts',
  ჭ: 'ch',
  ხ: 'kh',
  ჯ: 'j',
  ჰ: 'h',
};
const CYRILLIC = {
  а: 'a',
  б: 'b',
  в: 'v',
  г: 'g',
  д: 'd',
  е: 'e',
  ё: 'e',
  ж: 'zh',
  з: 'z',
  и: 'i',
  й: 'y',
  к: 'k',
  л: 'l',
  м: 'm',
  н: 'n',
  о: 'o',
  п: 'p',
  р: 'r',
  с: 's',
  т: 't',
  у: 'u',
  ф: 'f',
  х: 'kh',
  ц: 'ts',
  ч: 'ch',
  ш: 'sh',
  щ: 'sch',
  ъ: '',
  ы: 'y',
  ь: '',
  э: 'e',
  ю: 'yu',
  я: 'ya',
};
const LETTERS = { ...GEORGIAN, ...CYRILLIC };

export const transliterate = (text) => [...text].map((char) => LETTERS[char] ?? char).join('');

export function slugify(text) {
  return transliterate(
    String(text ?? '')
      .toLowerCase()
      .normalize('NFKD'),
  )
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 90);
}

/** Part numbers compare without separators: "BRK-882", "brk 882" and "BRK882" are equal. */
export const normalizeCode = (code) =>
  String(code ?? '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, '');

export const escapeRegex = (text) => String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const normalizeWord = (text) =>
  text
    .toLowerCase()
    .replace(/ё/g, 'е')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .normalize('NFC');

/** Splits text into words. Hyphenated words such as "5W-30" also yield the joined form "5w30". */
export function tokenize(text) {
  const tokens = new Set();
  for (const chunk of normalizeWord(String(text ?? '')).split(/[^\p{L}\p{N}\-/.]+/u)) {
    const parts = chunk.split(/[-/.]+/).filter(Boolean);
    if (parts.length > 1) tokens.add(parts.join(''));
    for (const part of parts) if (part.length > 1 || /\d/.test(part)) tokens.add(part);
  }
  return [...tokens];
}

/** Query words keep hyphenated expressions together ("5W-30" is one term, "5w30"). */
export function queryTerms(text) {
  const joined = normalizeWord(String(text ?? '')).replace(/(\d+)\s*w[\s-]*(\d+)/g, '$1w$2');
  return joined
    .split(/[^\p{L}\p{N}\-/.]+/u)
    .map((term) => term.replace(/[-/.]+/g, ''))
    .filter(Boolean)
    .slice(0, 8);
}

const SUFFIXES = [
  [/[\u10d0-\u10ff]/, /(ებისთვის|ებისა|ების|ებში|ებს|ები|ისთვის|ისა|ის|ით|ში|ი|ს|ა|ო)$/],
  [
    /[а-я]/,
    /(иями|ями|ами|ого|ему|ому|ыми|ими|ов|ев|ей|ый|ий|ой|ая|яя|ое|ее|ые|ие|ую|ам|ям|ах|ях|а|я|о|е|ы|и|у|ю|ь)$/,
  ],
  [/[a-z]/, /(ies|es|s)$/],
];

/** Light stemming: strips a common ending so that prefix matching covers inflected forms. */
export function stem(term) {
  if (term.length < 5 || /\d/.test(term)) return term;
  const [, pattern] = SUFFIXES.find(([script]) => script.test(term)) ?? [];
  const stemmed = pattern ? term.replace(pattern, '') : term;
  return stemmed.length >= 3 ? stemmed : term;
}

export function trigrams(term) {
  const padded = ` ${term} `;
  const grams = new Set();
  for (let i = 0; i < padded.length - 2; i += 1) grams.add(padded.slice(i, i + 3));
  return [...grams];
}

/** Damerau-Levenshtein distance (adjacent transpositions count as one edit). */
export function editDistance(a, b) {
  const rows = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j += 1) rows[0][j] = j;
  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1);
      }
    }
  }
  return rows[a.length][b.length];
}

/**
 * Condition for a list of words with one that starts with `prefix`. A range is several times faster
 * than a regular expression, which the database evaluates for every word of every product.
 */
export const anyStartsWith = (prefix) => ({ $elemMatch: { $gte: prefix, $lt: `${prefix}\uffff` } });
