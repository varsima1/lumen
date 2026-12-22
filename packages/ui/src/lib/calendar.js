/** Calendar arithmetic on YYYY-MM-DD texts. UTC only, so no time zone can move a day. */
const DAY_MS = 86_400_000;
const toDate = (iso) => new Date(`${iso}T00:00:00Z`);
const toIso = (date) => date.toISOString().slice(0, 10);

export const addDays = (iso, days) => toIso(new Date(toDate(iso).getTime() + days * DAY_MS));
/** Sunday is 0. */
export const weekdayOf = (iso) => toDate(iso).getUTCDay();
export const monthOf = (iso) => iso.slice(0, 7);

/** The same day in another month, or its last day when that month is shorter. */
export function addMonths(iso, months) {
  const date = toDate(iso);
  const day = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + months);
  const lastDay = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
  date.setUTCDate(Math.min(day, lastDay));
  return toIso(date);
}

/** Monday of the week of `iso`. */
export const startOfWeek = (iso) => addDays(iso, -((weekdayOf(iso) + 6) % 7));

/** Weeks (Monday first) of the month of `iso`; days of neighbouring months are null. */
export function monthGrid(iso) {
  const month = monthOf(iso);
  const weeks = [];
  for (let day = startOfWeek(`${month}-01`); monthOf(day) <= month; day = addDays(day, 7))
    weeks.push(
      Array.from({ length: 7 }, (_, index) => addDays(day, index)).map((date) =>
        monthOf(date) === month ? date : null,
      ),
    );
  return weeks;
}

/** ISO dates sort as texts. */
export const clampDate = (iso, min, max) => (min && iso < min ? min : max && iso > max ? max : iso);
