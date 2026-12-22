/** Parts of the day a free time belongs to: `[id, first minute]`. */
const PARTS = [
  ['morning', 0],
  ['afternoon', 12 * 60],
  ['evening', 17 * 60],
];

/** Groups slots by part of the day: `[{ id, slots }]`, without empty parts. */
export function slotsByPart(slots) {
  return PARTS.map(([id, from], index) => ({
    id,
    slots: slots.filter(({ start }) => start >= from && start < (PARTS[index + 1]?.[1] ?? Infinity)),
  })).filter((part) => part.slots.length);
}

/** What a calendar needs to know about the opening days of the workshop. */
export const closedDaysOf = ({ hours, closedDates = [] }) => ({
  closedDays: hours.filter(({ closed }) => closed).map(({ day }) => day),
  isClosed: (iso) => closedDates.some(({ date }) => date === iso),
});

export const isoDate = (value) => (/^\d{4}-\d{2}-\d{2}$/.test(value ?? '') ? value : '');

/** Accepts only a full minute of the day from an address parameter. */
export function minuteOf(value) {
  const minute = Number(value);
  return value && Number.isInteger(minute) && minute >= 0 && minute < 1440 ? minute : null;
}
