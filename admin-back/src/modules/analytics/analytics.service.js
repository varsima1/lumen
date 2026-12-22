import { isObjectId } from '@lumen/server-core/common/validators';
import { localNow, addDays } from '@lumen/server-core/modules/bookings/schedule';
import { Metric } from '@lumen/server-core/modules/analytics/metric.model';
import { Category } from '@lumen/server-core/modules/categories/category.model';
import { Product } from '@lumen/server-core/modules/products/product.model';
import { SearchQuery } from '@lumen/server-core/modules/search/search.models';
import { VehicleGeneration } from '@lumen/server-core/modules/vehicles/vehicle.models';

async function top(metric, from, limit = 8) {
  return Metric.aggregate([
    { $match: { metric, day: { $gte: from } } },
    { $group: { _id: '$subject', count: { $sum: '$count' } } },
    { $sort: { count: -1 } },
    { $limit: limit },
  ]);
}

async function withLabels(rows, Model, select, populate = []) {
  const ids = rows.map(({ _id }) => _id).filter(isObjectId);
  const docs = await Model.find({ _id: { $in: ids } })
    .select(select)
    .populate(populate)
    .lean();
  return rows.flatMap(({ _id, count }) => {
    const doc = docs.find((item) => String(item._id) === _id);
    return doc ? [{ id: _id, count, item: doc }] : [];
  });
}

const searches = (from, match = {}) =>
  SearchQuery.aggregate([
    { $match: { day: { $gte: from }, ...match } },
    { $group: { _id: '$query', count: { $sum: '$count' }, results: { $last: '$results' } } },
    { $sort: { count: -1 } },
    { $limit: 10 },
  ]);

const daily = (metric, from) =>
  Metric.aggregate([
    { $match: { metric, day: { $gte: from } } },
    { $group: { _id: '$day', count: { $sum: '$count' } } },
    { $sort: { _id: 1 } },
  ]);

const MODEL_PATH = { path: 'model', select: 'name make', populate: { path: 'make', select: 'name' } };

export async function analyticsReport(days = 30) {
  const from = addDays(localNow().date, -Math.min(Math.max(days, 1), 180) + 1);
  const [viewed, requested, categories, vehicles, popular, empty, views, inquiries, bookings] =
    await Promise.all([
      top('product_view', from).then((rows) => withLabels(rows, Product, 'name sku')),
      top('product_requested', from).then((rows) => withLabels(rows, Product, 'name sku')),
      top('category_view', from).then((rows) => withLabels(rows, Category, 'name')),
      top('vehicle_selected', from).then((rows) =>
        withLabels(rows, VehicleGeneration, 'name code model', MODEL_PATH),
      ),
      searches(from),
      searches(from, { results: 0 }),
      daily('product_view', from),
      daily('inquiry_submitted', from),
      daily('booking_submitted', from),
    ]);
  return {
    from,
    viewed,
    requested,
    categories,
    vehicles,
    popularSearches: popular,
    emptySearches: empty,
    series: { views, inquiries, bookings },
  };
}
