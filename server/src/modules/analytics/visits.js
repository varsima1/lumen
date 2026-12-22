/** Counts page views without storing anything about visitors: repeats are only remembered in memory. */
import { createHash, randomBytes } from 'node:crypto';
import { bySlug } from '@lumen/server-core/common/plugins';
import { logger } from '@lumen/server-core/config/logger';
import { track } from '@lumen/server-core/modules/analytics/metric.model';
import { Category } from '@lumen/server-core/modules/categories/category.model';
import { Product } from '@lumen/server-core/modules/products/product.model';
import { VehicleGeneration } from '@lumen/server-core/modules/vehicles/vehicle.models';
import { isInternal } from '../../middleware/limits.js';

const REPEAT_WINDOW_MS = 30 * 60_000;
const MAX_REMEMBERED = 20_000;
const salt = randomBytes(16);
const seen = new Map();

/** True once per visitor address and subject within the window. */
export function isFirstVisit(address, subject, now = Date.now()) {
  const key = createHash('sha256').update(salt).update(`${address} ${subject}`).digest('base64');
  if (now - (seen.get(key) ?? -Infinity) < REPEAT_WINDOW_MS) return false;
  seen.delete(key);
  if (seen.size >= MAX_REMEMBERED) seen.delete(seen.keys().next().value);
  seen.set(key, now);
  return true;
}

const SUBJECTS = {
  product_view: Product,
  category_view: Category,
  vehicle_selected: VehicleGeneration,
};

/** Only existing records are counted, so invented ids cannot fill the collection. */
async function count(req, metric, filter) {
  const record = await SUBJECTS[metric].exists(filter);
  if (record && isFirstVisit(req.ip, `${metric} ${record._id}`)) await track(metric, record._id);
}

/** A failing counter never affects the visitor. */
const quietly = (work) => work.catch((error) => logger.warn({ err: error }, 'A visit was not counted'));

export const countEvent = (req, metric, id) => quietly(count(req, metric, { _id: id }));

export const countProductView = (req, slug) => {
  if (!isInternal(req)) void quietly(count(req, 'product_view', bySlug(slug)));
};
