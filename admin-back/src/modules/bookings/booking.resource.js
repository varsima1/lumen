import { AppError, conflict, invalid } from '@lumen/server-core/common/errors';
import { withLock } from '@lumen/server-core/common/lock';
import { isCalendarDate } from '@lumen/server-core/common/dates';
import { Booking, bookingLock } from '@lumen/server-core/modules/bookings/booking.model';
import { peakLoad } from '@lumen/server-core/modules/bookings/schedule';
import { getSettings } from '@lumen/server-core/modules/settings/settings.service';
import { appendNote } from '../../common/notes.js';
import { defineResource } from '../../common/resource.js';
import { notifyStaff } from '../notifications/notification.service.js';

/** Confirmed work may never exceed the capacity; pending requests may, until staff decide. */
async function assertCapacity(doc, next) {
  const [{ booking: config }, others] = await Promise.all([
    getSettings(),
    Booking.find({ date: next.date, status: 'confirmed', _id: { $ne: doc._id } }).lean(),
  ]);
  if (peakLoad(others, next.startMinute, next.endMinute) >= config.capacity)
    throw conflict('capacity_exceeded');
}

async function reschedule(doc, data) {
  const startMinute = Number(data.startMinute ?? doc.startMinute);
  if (!Number.isInteger(startMinute)) throw invalid({ startMinute: 'invalid' });
  const next = {
    date: data.date ?? doc.date,
    startMinute,
    endMinute: startMinute + doc.endMinute - doc.startMinute,
    status: data.status ?? doc.status,
  };
  if (!isCalendarDate(next.date)) throw invalid({ date: 'invalid_date' });
  if (next.status === 'confirmed') await assertCapacity(doc, next);
  return next;
}

/** Runs under the same day lock as public bookings, single and bulk updates alike. */
function underDayLock(current, input, work) {
  const date = String(input.date ?? current.date);
  return withLock(bookingLock(date), async () => {
    const moved = !input.date && !(await Booking.exists({ _id: current._id, date }));
    if (moved) throw new AppError(503, 'busy_try_again');
    return work();
  });
}

export const bookingResource = defineResource({
  name: 'bookings',
  model: Booking,
  permission: 'bookings',
  noCreate: true,
  search: ['number', 'name', 'phone', 'vehicle.label', 'serviceName'],
  filters: ['status', 'service', 'date', 'customer'],
  bulkFields: ['status'],
  readOnly: ['number', 'service', 'serviceName', 'endMinute', 'customer'],
  sort: { date: -1, startMinute: 1 },
  populate: [{ path: 'service', select: 'name durationMinutes' }],
  around: underDayLock,
  async prepare(data, { doc, user }) {
    return { ...appendNote(data, doc, user), ...(await reschedule(doc, data)) };
  },
  async afterSave(doc, { previous }) {
    if (previous.status === doc.status) return;
    await notifyStaff({
      type: 'booking_status',
      permission: 'bookings:read',
      params: { number: doc.number, status: doc.status },
      link: `/bookings/${doc.id}`,
    });
  },
});

export async function calendar({ from, to }) {
  if (![from, to].every(isCalendarDate)) throw invalid({ from: 'invalid_date' });
  return Booking.find({ date: { $gte: from, $lte: to } })
    .select('number serviceName date startMinute endMinute name phone status vehicle.label')
    .sort({ date: 1, startMinute: 1 })
    .limit(1000)
    .lean();
}
