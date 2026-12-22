import { nextNumber } from '@lumen/server-core/common/counter';
import { invalid } from '@lumen/server-core/common/errors';
import { track } from '@lumen/server-core/modules/analytics/metric.model';
import { Product } from '@lumen/server-core/modules/products/product.model';
import { visibleProducts } from '@lumen/server-core/modules/products/product.query';
import { Request } from '@lumen/server-core/modules/requests/request.model';
import { afterResponse } from '../../common/background.js';

/** Prices always come from the database, never from the browser. */
async function snapshotItems(items) {
  const products = await Product.find({
    ...(await visibleProducts()),
    _id: { $in: items.map(({ product }) => product) },
  })
    .select('name sku variants effectivePriceTetri')
    .lean();
  return items.map(({ product: id, variant: variantId, quantity }) => {
    const product = products.find(({ _id }) => _id.equals(id));
    if (!product) throw invalid({ items: 'product_unavailable' });
    const variant = variantId ? product.variants.find(({ _id }) => _id.equals(variantId)) : null;
    if (variantId && !variant) throw invalid({ items: 'product_unavailable' });
    return {
      product: product._id,
      variant: variant?._id ?? null,
      name: product.name,
      variantName: variant?.name,
      sku: variant?.sku ?? product.sku,
      quantity,
      unitPriceTetri: variant
        ? (variant.salePriceTetri ?? variant.priceTetri ?? product.effectivePriceTetri)
        : product.effectivePriceTetri,
    };
  });
}

export async function createRequest(input, customer) {
  const items = await snapshotItems(input.items);
  const request = await Request.create({
    ...input,
    items,
    number: await nextNumber('INQ'),
    estimatedTotalTetri: items.reduce(
      (sum, { unitPriceTetri, quantity }) => sum + (unitPriceTetri ?? 0) * quantity,
      0,
    ),
    customer: customer?._id ?? null,
  });
  const products = new Set(items.map(({ product }) => String(product)));
  afterResponse(
    track('inquiry_submitted', request.type),
    ...items.map(({ product, quantity }) => track('product_requested', product, quantity)),
    // Counts inquiries instead of pieces; the admin API derives popularity from it.
    ...[...products].map((product) => track('product_inquired', product)),
  );
  return request;
}
