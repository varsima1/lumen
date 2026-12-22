import { nextNumber } from '@lumen/server-core/common/counter';
import { AppError, conflict, notFound } from '@lumen/server-core/common/errors';
import { pickText } from '@lumen/server-core/common/localized';
import { withLock } from '@lumen/server-core/common/lock';
import { PUBLISHED } from '@lumen/server-core/common/plugins';
import { track } from '@lumen/server-core/modules/analytics/metric.model';
import { Booking, bookingLock, OCCUPYING } from '@lumen/server-core/modules/bookings/booking.model';
import { buildSlots } from '@lumen/server-core/modules/bookings/schedule';
import { Service } from '@lumen/server-core/modules/services/service.model';
import { getSettings } from '@lumen/server-core/modules/settings/settings.service';
import { BookingLoad } from '../account/activity.models.js';
import { afterResponse } from '../../common/background.js';

async function bookableService(id) {
  const service = await Service.findOne({ _id: id, bookable: true, ...PUBLISHED }).lean();
  if (!service) throw notFound('service_not_found');
  return service;
}

export async function availability(serviceId, date) {
  const [{ booking: config }, { durationMinutes }] = await Promise.all([
    getSettings(),
    bookableService(serviceId),
  ]);
  if (!config.enabled) throw new AppError(409, 'booking_disabled');
  const bookings = await BookingLoad.find({ date, status: { $in: OCCUPYING } }).lean();
  return {
    date,
    durationMinutes,
    slots: buildSlots({ config, date, duration: durationMinutes, bookings }),
  };
}

export async function createBooking(input, customer) {
  const service = await bookableService(input.service);
  const booking = await withLock(bookingLock(input.date), async ({ assertHeld }) => {
    const { slots } = await availability(input.service, input.date);
    if (!slots.some(({ start, available }) => available && start === input.startMinute))
      throw conflict('slot_unavailable');
    const number = await nextNumber('BKG');
    await assertHeld();
    return Booking.create({
      ...input,
      number,
      serviceName: pickText(service.name, 'ka'),
      endMinute: input.startMinute + service.durationMinutes,
      customer: customer?._id ?? null,
    });
  });
  afterResponse(track('booking_submitted', service._id));
  return booking;
}
