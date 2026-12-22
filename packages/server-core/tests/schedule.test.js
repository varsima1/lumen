import { describe, expect, it } from 'vitest';
import { setAppRole } from '../src/role.js';
import { isCalendarDate } from '../src/common/dates.js';
import { buildSlots, openingHours, peakLoad } from '../src/modules/bookings/schedule.js';

setAppRole('public');
const config = {
  slotMinutes: 60,
  capacity: 1,
  leadTimeHours: 2,
  maxDaysAhead: 60,
  hours: [{ day: 1, closed: false, open: 540, close: 720 }],
  closedDates: [{ date: '2027-01-11' }],
};
const now = { date: '2027-01-01', minute: 600 };

describe('dates', () => {
  it.each(['2027-02-31', '2027-13-01', '2027-1-1', '', null, 20270101])('refuses %s', (value) => {
    expect(isCalendarDate(value)).toBe(false);
  });
  it('accepts a leap day', () => expect(isCalendarDate('2028-02-29')).toBe(true));
});

describe('schedule', () => {
  it('offers no time on impossible, closed or distant dates', () => {
    for (const date of ['2027-02-31', '2027-01-05', '2027-01-11', '2027-12-06', '2026-12-28'])
      expect(buildSlots({ config, date, duration: 60, bookings: [], now })).toEqual([]);
    expect(openingHours(config, '2027-02-31')).toBeNull();
  });

  it('respects the lead time, also across midnight', () => {
    const starts = (leadTimeHours, minute) =>
      buildSlots({
        config: { ...config, leadTimeHours },
        date: '2027-01-04',
        duration: 60,
        bookings: [],
        now: { date: '2027-01-03', minute },
      })
        .filter(({ available }) => available)
        .map(({ start }) => start);
    expect(starts(2, 600)).toEqual([540, 600, 660]);
    expect(starts(24, 600)).toEqual([600, 660]);
    expect(starts(24, 601)).toEqual([660]);
    expect(starts(48, 600)).toEqual([]);
  });

  it('marks occupied times', () => {
    const bookings = [{ startMinute: 570, endMinute: 630 }];
    const slots = buildSlots({ config, date: '2027-01-04', duration: 60, bookings, now });
    expect(slots).toEqual([
      { start: 540, available: false },
      { start: 600, available: false },
      { start: 660, available: true },
    ]);
  });

  it('counts simultaneous work only', () => {
    const bookings = [
      { startMinute: 540, endMinute: 600 },
      { startMinute: 600, endMinute: 660 },
    ];
    expect(peakLoad(bookings, 540, 660)).toBe(1);
  });
});
