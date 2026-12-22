import { getSettings } from '@lumen/server-core/modules/settings/settings.service';
import { CustomerBooking, CustomerRequest } from './activity.models.js';

const LIMIT = 50;

/** History of the signed-in customer. Estimates disappear together with all other prices. */
export async function customerActivity(customer) {
  const own = { customer: customer._id };
  const { showPrices } = await getSettings();
  const [inquiries, bookings] = await Promise.all([
    CustomerRequest.find(own)
      .select(showPrices ? '-customer' : '-customer -estimatedTotalTetri')
      .sort({ createdAt: -1 })
      .limit(LIMIT)
      .lean(),
    CustomerBooking.find(own).select('-customer').sort({ date: -1 }).limit(LIMIT).lean(),
  ]);
  return { inquiries, bookings };
}
