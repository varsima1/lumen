import { addDays, localNow } from '@lumen/server-core/modules/bookings/schedule';
import { Metric } from '@lumen/server-core/modules/analytics/metric.model';
import { Product } from '@lumen/server-core/modules/products/product.model';

/** What one event adds to the popularity of a product. */
const WEIGHTS = { product_view: 1, product_inquired: 5 };
const MAX_AGE_DAYS = 30;

/** Adds new counts of the public server to the products. Each count is claimed before it is used. */
export async function rollUpPopularity() {
  const pending = Metric.find({
    metric: { $in: Object.keys(WEIGHTS) },
    day: { $gte: addDays(localNow().date, -MAX_AGE_DAYS) },
    $expr: { $gt: ['$count', { $ifNull: ['$rolledUp', 0] }] },
  })
    .lean()
    .cursor();
  for await (const { _id, metric, subject, count, rolledUp = null } of pending) {
    const claim = await Metric.updateOne({ _id, rolledUp }, { rolledUp: count });
    if (!claim.modifiedCount) continue;
    await Product.updateOne(
      { _id: subject },
      { $inc: { popularity: WEIGHTS[metric] * (count - rolledUp) } },
      { timestamps: false },
    );
  }
}
