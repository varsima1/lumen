/**
 * Locale formatting without `Intl`: Node and browsers ship different Georgian data, and any difference
 * between the server and the first client render would break hydration.
 */
const GAP = '\u00a0';
const DECIMAL_MARK = { ka: ',', en: '.', ru: ',' };
const GROUP_MARK = { ka: GAP, en: ',', ru: GAP };

const group = (digits, mark) => digits.replace(/\B(?=(\d{3})+$)/g, mark);

/** Prices are stored in tetri. An absent price gives an empty text, never "NaN". */
export function formatPrice(tetri) {
  if (!Number.isFinite(tetri)) return '';
  const [whole, fraction] = (Math.abs(tetri) / 100).toFixed(2).split('.');
  return `${tetri < 0 ? '−' : ''}${group(whole, GAP)}${fraction === '00' ? '' : `.${fraction}`}${GAP}₾`;
}

/** Up to three decimals, grouped by thousands. */
export function formatNumber(value, lang) {
  if (!Number.isFinite(value)) return '';
  const [whole, fraction] = String(Math.abs(Number(value.toFixed(3)))).split('.');
  const digits = group(whole, GROUP_MARK[lang] ?? GAP);
  return `${value < 0 ? '−' : ''}${digits}${fraction ? `${DECIMAL_MARK[lang] ?? ','}${fraction}` : ''}`;
}

const list = (names) => names.split(' ');
/** Month names inside a date. */
const MONTHS = {
  ka: list(
    'იანვარი თებერვალი მარტი აპრილი მაისი ივნისი ივლისი აგვისტო სექტემბერი ოქტომბერი ნოემბერი დეკემბერი',
  ),
  en: list('January February March April May June July August September October November December'),
  ru: list('января февраля марта апреля мая июня июля августа сентября октября ноября декабря'),
};
/** Month names standing alone, as in a calendar title. Only Russian differs. */
const MONTH_TITLES = {
  ...MONTHS,
  ru: list('Январь Февраль Март Апрель Май Июнь Июль Август Сентябрь Октябрь Ноябрь Декабрь'),
};
export const monthTitle = (month, year, lang) => `${(MONTH_TITLES[lang] ?? MONTH_TITLES.ka)[month]} ${year}`;

const TBILISI_OFFSET_MS = 4 * 3_600_000;
/** The moment shifted so that its UTC fields read as Tbilisi wall-clock time, or null when invalid. */
function inTbilisi(value) {
  const time = value === null || value === undefined || value === '' ? NaN : new Date(value).getTime();
  return Number.isNaN(time) ? null : new Date(time + TBILISI_OFFSET_MS);
}
const dayAndMonth = (date, lang) => `${date.getUTCDate()} ${(MONTHS[lang] ?? MONTHS.ka)[date.getUTCMonth()]}`;
const withYear = (date, lang) =>
  `${dayAndMonth(date, lang)}${lang === 'ka' ? ',' : ''} ${date.getUTCFullYear()}`;

export function formatDate(value, lang) {
  const date = inTbilisi(value);
  return date ? withYear(date, lang) : '';
}
/** The year is shown only when it is not the current one. */
export function formatDateTime(value, lang) {
  const date = inTbilisi(value);
  if (!date) return '';
  const day = date.getUTCFullYear() === inTbilisi(Date.now()).getUTCFullYear() ? dayAndMonth : withYear;
  return `${day(date, lang)}, ${formatTime(date.getUTCHours() * 60 + date.getUTCMinutes())}`;
}

/** Minutes of the day as HH:MM. */
export const formatTime = (minutes) =>
  `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

/** Calendar date in Tbilisi as YYYY-MM-DD. */
export const todayIso = (offsetDays = 0) =>
  new Date(Date.now() + TBILISI_OFFSET_MS + offsetDays * 86_400_000).toISOString().slice(0, 10);
