import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { todayIso } from '@lumen/shared-utils/format';
import { BookingForm } from '../src/features/services/BookingForm.jsx';
import { closedDaysOf, isoDate, minuteOf, slotsByPart } from '../src/features/services/schedule.js';
import { renderSite } from './render.jsx';

const name = (text) => ({ ka: text, en: text, ru: text });
const services = [
  { _id: 's1', name: name('Oil change'), durationMinutes: 45, bookable: true },
  { _id: 's2', name: name('Diagnostics'), durationMinutes: 60, bookable: true },
];
const slots = [570, 720, 1020].map((start) => ({ start, available: start !== 720 }));

function mockApi(book) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
    const [body, status = 200] = String(url).includes('/availability')
      ? [{ data: { slots } }]
      : String(url).includes('/bookings')
        ? book()
        : [{ data: null }];
    return Promise.resolve(
      new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } }),
    );
  });
}

describe('schedule', () => {
  it('groups times by part of the day and leaves empty parts out', () => {
    expect(slotsByPart(slots).map(({ id, slots: list }) => [id, list.length])).toEqual([
      ['morning', 1],
      ['afternoon', 1],
      ['evening', 1],
    ]);
    expect(slotsByPart(slots.slice(0, 1)).map(({ id }) => id)).toEqual(['morning']);
  });
  it('knows closed weekdays and closed dates', () => {
    const { closedDays, isClosed } = closedDaysOf({
      hours: [
        { day: 0, closed: true },
        { day: 1, closed: false },
      ],
      closedDates: [{ date: '2027-01-07' }],
    });
    expect(closedDays).toEqual([0]);
    expect([isClosed('2027-01-07'), isClosed('2027-01-08')]).toEqual([true, false]);
  });
  it('ignores broken address parameters', () => {
    expect([isoDate('2026-12-28'), isoDate('x'), isoDate(null)]).toEqual(['2026-12-28', '', '']);
    expect([minuteOf('600'), minuteOf('0'), minuteOf('abc'), minuteOf(null), minuteOf('9999')]).toEqual([
      600,
      0,
      null,
      null,
      null,
    ]);
  });
});

describe('BookingForm', () => {
  const path = `/en/booking?service=s1&date=${todayIso(1)}&time=570`;
  const fillContact = async () => {
    await userEvent.type(screen.getByLabelText(/^Name/), 'Nino');
    await userEvent.type(screen.getByLabelText(/^Phone/), '+995 555 12 34 56');
  };

  it('takes over service, day and time from the address and confirms', async () => {
    const calls = mockApi(() => [{ data: { number: 'LB-1', date: todayIso(1), startMinute: 570 } }, 201]);
    renderSite(<BookingForm services={services} />, { path });
    expect(await screen.findByRole('radio', { name: '09:30' })).toBeChecked();
    expect(screen.getByRole('radio', { name: '12:00' })).toBeDisabled();
    await fillContact();
    await userEvent.click(screen.getByRole('button', { name: 'Request booking' }));
    expect(await screen.findByText('LB-1')).toBeInTheDocument();
    const [, request] = calls.mock.calls.find(([url]) => String(url).endsWith('/bookings'));
    expect(JSON.parse(request.body)).toMatchObject({ service: 's1', startMinute: 570, website: '' });
  });

  it('drops a time that was taken meanwhile', async () => {
    mockApi(() => [{ error: { code: 'slot_unavailable' } }, 409]);
    renderSite(<BookingForm services={services} />, { path });
    await screen.findByRole('radio', { name: '09:30' });
    await fillContact();
    await userEvent.click(screen.getByRole('button', { name: 'Request booking' }));
    await waitFor(() => expect(screen.getByRole('radio', { name: '09:30' })).not.toBeChecked());
    expect(screen.getByLabelText(/^Name/)).toHaveValue('Nino');
  });
});
