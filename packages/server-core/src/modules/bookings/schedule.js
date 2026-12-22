/** Pure scheduling helpers. Dates are workshop-local (Asia/Tbilisi) `YYYY-MM-DD` strings. */
import { isCalendarDate } from '../../common/dates.js';

const TIME_ZONE = 'Asia/Tbilisi';
const DAY_MS = 86_400_000;

const formatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

export function localNow(now = new Date()) {
  const parts = Object.fromEntries(formatter.formatToParts(now).map(({ type, value }) => [type, value]));
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    minute: Number(parts.hour) * 60 + Number(parts.minute),
  };
}

export const addDays = (date, days) =>
  new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
const daysBetween = (from, to) =>
  Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS);

/** Highest number of simultaneous bookings inside [start, end). */
export function peakLoad(bookings, start, end) {
  const overlapping = bookings.filter((booking) => booking.startMinute < end && booking.endMinute > start);
  const points = [start, ...overlapping.map(({ startMinute }) => Math.max(startMinute, start))];
  return Math.max(
    ...points.map((point) => overlapping.filter((b) => b.startMinute <= point && b.endMinute > point).length),
  );
}

export function openingHours(config, date) {
  if (!isCalendarDate(date) || config.closedDates.some((closed) => closed.date === date)) return null;
  const day = new Date(`${date}T00:00:00Z`).getUTCDay();
  const hours = config.hours.find((entry) => entry.day === day);
  return hours && !hours.closed && hours.close > hours.open ? hours : null;
}

/** Start times (minutes after midnight) with their availability. */
export function buildSlots({ config, date, duration, bookings, now = localNow() }) {
  const hours = openingHours(config, date);
  const offset = hours ? daysBetween(now.date, date) : -1;
  if (!hours || offset < 0 || offset > config.maxDaysAhead) return [];
  const earliest = now.minute + config.leadTimeHours * 60 - offset * 1440;
  const slots = [];
  for (let start = hours.open; start + duration <= hours.close; start += config.slotMinutes) {
    const free = start >= earliest && peakLoad(bookings, start, start + duration) < config.capacity;
    slots.push({ start, available: free });
  }
  return slots;
}
