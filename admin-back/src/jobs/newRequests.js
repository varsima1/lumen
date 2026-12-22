/** Notifies staff about inquiries and bookings, which the public server only stores. */
import { Booking } from '@lumen/server-core/modules/bookings/booking.model';
import { Request } from '@lumen/server-core/modules/requests/request.model';
import { notifyStaff } from '../modules/notifications/notification.service.js';
import { JobState } from './jobState.model.js';

const STATE = 'request-notifications';
/** Records can become visible slightly out of order; `sourceKey` makes reading them twice harmless. */
const OVERLAP_MS = 5 * 60_000;

const describeInquiry = ({ _id, number, name }) => ({
  type: 'inquiry_new',
  permission: 'inquiries:read',
  params: { number, name },
  link: `/inquiries/${_id}`,
  sourceKey: `inquiry:${_id}`,
});
const describeBooking = ({ _id, number, serviceName, date }) => ({
  type: 'booking_new',
  permission: 'bookings:read',
  params: { number, service: serviceName, date },
  link: `/bookings/${_id}`,
  sourceKey: `booking:${_id}`,
});

/** Everything stored before the first run was handled by the previous version. */
export const startNotifyingFrom = (since) =>
  JobState.updateOne({ _id: STATE }, { $setOnInsert: { since, baseline: since } }, { upsert: true });

export async function notifyNewRequests() {
  const startedAt = new Date();
  await startNotifyingFrom(startedAt);
  const { since, baseline } = await JobState.findById(STATE).lean();
  const after = new Date(Math.max(since - OVERLAP_MS, baseline));
  for (const [model, describe] of [
    [Request, describeInquiry],
    [Booking, describeBooking],
  ]) {
    const created = model
      .find({ createdAt: { $gt: after } })
      .sort({ createdAt: 1 })
      .lean()
      .cursor();
    for await (const doc of created) await notifyStaff(describe(doc));
  }
  await JobState.updateOne({ _id: STATE }, { since: startedAt });
}
