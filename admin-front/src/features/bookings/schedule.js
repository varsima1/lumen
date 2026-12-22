/**
 * The workshop day as the calendar draws it. The server applies the same rules and has the last word;
 * dates are workshop-local `YYYY-MM-DD`, times are minutes after midnight.
 */
import { weekdayOf } from '@lumen/ui/lib/calendar';

const DEFAULT_DAY = { open: 9 * 60, close: 18 * 60 };
const OVER = new Set(['cancelled', 'rejected', 'no_show']);

/** Takes a place in the workshop, or may still take one. */
export const isActive = ({ status }) => !OVER.has(status);

/** Highest number of simultaneous bookings inside [start, end). */
export function peakLoad(bookings, start, end) {
  const inside = bookings.filter((item) => item.startMinute < end && item.endMinute > start);
  const points = [start, ...inside.map(({ startMinute }) => Math.max(startMinute, start))];
  return Math.max(
    ...points.map((point) => inside.filter((b) => b.startMinute <= point && b.endMinute > point).length),
  );
}

/** Opening hours of a date, or null when the workshop is closed. */
export function openingHours({ hours = [], closedDates = [] }, date) {
  if (closedDates.some((closed) => closed.date === date)) return null;
  const day = hours.find((entry) => entry.day === weekdayOf(date));
  return day && !day.closed && day.close > day.open ? day : null;
}

/** Whole hours that hold every opening time and every booking of the given days. */
export function visibleRange(config, dates, bookings) {
  const open = dates.map((date) => openingHours(config, date)).filter(Boolean);
  const from = Math.min(
    ...(open.length ? open : [DEFAULT_DAY]).map((day) => day.open),
    ...bookings.map(({ startMinute }) => startMinute),
  );
  const to = Math.max(
    ...(open.length ? open : [DEFAULT_DAY]).map((day) => day.close),
    ...bookings.map(({ endMinute }) => endMinute),
  );
  return { from: Math.floor(from / 60) * 60, to: Math.ceil(to / 60) * 60 };
}

/**
 * Places overlapping bookings next to each other. Every booking gets `lane` and `lanes`, the number of
 * columns shared by its group of overlapping neighbours.
 */
export function layoutLanes(bookings) {
  const sorted = [...bookings].sort((a, b) => a.startMinute - b.startMinute || b.endMinute - a.endMinute);
  const placed = [];
  let group = [];
  let groupEnd = -Infinity;
  const closeGroup = () => {
    const lanes = Math.max(0, ...group.map(({ lane }) => lane + 1));
    placed.push(...group.map((item) => ({ ...item, lanes })));
    group = [];
  };
  for (const booking of sorted) {
    if (booking.startMinute >= groupEnd) closeGroup();
    const taken = new Set(
      group.filter(({ endMinute }) => endMinute > booking.startMinute).map(({ lane }) => lane),
    );
    let lane = 0;
    while (taken.has(lane)) lane += 1;
    group.push({ ...booking, lane });
    groupEnd = group.length === 1 ? booking.endMinute : Math.max(groupEnd, booking.endMinute);
  }
  closeGroup();
  return placed;
}

/**
 * Start times of a day for a job of `duration` minutes. `free` is the number of places left between the
 * confirmed bookings, or null when the capacity is not known to this role.
 */
export function startTimes({ config, date, duration, bookings }) {
  const day = openingHours(config, date);
  if (!day) return [];
  const { slotMinutes = 30, capacity } = config;
  const confirmed = bookings.filter(({ status }) => status === 'confirmed');
  const times = [];
  for (let start = day.open; start + duration <= day.close; start += slotMinutes) {
    const free = capacity
      ? Math.max(0, capacity - peakLoad(confirmed, start, start + duration))
      : null;
    times.push({ start, free });
  }
  return times;
}
