import { REQUEST_STATUSES } from '@lumen/shared-contracts/enums';
import { LIVE, PUBLISHED } from '@lumen/server-core/common/plugins';
import { Booking, OCCUPYING } from '@lumen/server-core/modules/bookings/booking.model';
import { localNow } from '@lumen/server-core/modules/bookings/schedule';
import { Product } from '@lumen/server-core/modules/products/product.model';
import { Request } from '@lumen/server-core/modules/requests/request.model';
import { Engine } from '@lumen/server-core/modules/vehicles/vehicle.models';
import { AuditLog } from '../audit/audit.model.js';
import { missingContent } from '../translations/missing.service.js';
import { analyticsReport } from './analytics.service.js';

async function inquiriesByStatus() {
  const rows = await Request.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]);
  const counts = new Map(rows.map(({ _id, count }) => [_id, count]));
  return Object.fromEntries(REQUEST_STATUSES.map((status) => [status, counts.get(status) ?? 0]));
}

const upcomingBookings = () =>
  Booking.find({ date: { $gte: localNow().date }, status: { $in: OCCUPYING } })
    .sort({ date: 1, startMinute: 1 })
    .limit(6)
    .select('number serviceName date startMinute status name')
    .lean();

const latestInquiries = () =>
  Request.find()
    .sort({ createdAt: -1 })
    .limit(6)
    .select('number type status name estimatedTotalTetri createdAt')
    .lean();

const lowStockProducts = () =>
  Product.find({ ...LIVE, trackStock: true, $expr: { $lte: ['$stock', '$lowStockThreshold'] } })
    .sort({ stock: 1 })
    .limit(8)
    .select('name sku stock lowStockThreshold')
    .lean();

export async function dashboard() {
  const [
    products,
    published,
    vehicles,
    pendingBookings,
    byStatus,
    upcoming,
    recentInquiries,
    lowStock,
    activity,
    missing,
    report,
  ] = await Promise.all([
    Product.countDocuments(LIVE),
    Product.countDocuments(PUBLISHED),
    Engine.countDocuments(LIVE),
    Booking.countDocuments({ status: 'pending' }),
    inquiriesByStatus(),
    upcomingBookings(),
    latestInquiries(),
    lowStockProducts(),
    AuditLog.find().select('-ip').sort({ createdAt: -1 }).limit(8).lean(),
    missingContent({ limit: 0 }),
    analyticsReport(30),
  ]);
  return {
    counts: {
      products,
      published,
      newInquiries: byStatus.new,
      openInquiries: byStatus.new + byStatus.pending + byStatus.contacted,
      pendingBookings,
      vehicles,
      missingTranslations: missing.total,
    },
    inquiriesByStatus: byStatus,
    upcoming,
    recentInquiries,
    lowStock,
    failedSearches: report.emptySearches,
    activity,
    report,
  };
}
