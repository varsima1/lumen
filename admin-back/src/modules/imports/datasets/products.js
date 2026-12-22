import { APPROVAL_LEVELS, AVAILABILITY, PUBLISH_STATUSES } from '@lumen/shared-contracts/enums';
import { compact } from '@lumen/server-core/common/objects';
import { LIVE } from '@lumen/server-core/common/plugins';
import { Product } from '@lumen/server-core/modules/products/product.model';
import { productResource } from '../../products/product.resource.js';
import {
  enumCell,
  localizedCells,
  localizedColumns,
  localizedOut,
  numberCell,
  priceCell,
  priceOut,
  requireCell,
  RowError,
  splitList,
} from '../values.js';
import { brandByRef, categoryByRef } from './lookup.js';

const findBySku = (row) =>
  Product.findOne({ sku: requireCell(row, 'sku') }).select('+search.codes +search.tokens');
const productRows = (select, map) =>
  async function* rows() {
    for await (const product of Product.find(LIVE)
      .select(select)
      .populate([
        { path: 'brand', select: 'slug' },
        { path: 'category', select: 'slug' },
      ])
      .lean()
      .cursor())
      yield map(product);
  };

/** "viscosity=5W-30; api=SP + SN". The spaces around "+" matter, because values such as "G12++" contain it. */
function attributeCell(row, existing = []) {
  if (!row.attributes) return undefined;
  const values = new Map(existing.map(({ key, value }) => [key, value]));
  for (const pair of splitList(row.attributes)) {
    const [key, ...rest] = pair.split('=');
    if (!rest.length) throw new RowError('invalid', 'attributes', pair);
    const value = rest.join('=').trim();
    values.set(key.trim(), value.includes(' + ') ? value.split(' + ').map((item) => item.trim()) : value);
  }
  return [...values].map(([key, value]) => ({ key, value }));
}

/** "API SP:claims; MB 229.51:approved:certificate no." */
const approvalsCell = (row) =>
  splitList(row.approvals)?.map((item) => {
    const [standard, level = 'claims', ...reference] = item.split(':').map((part) => part.trim());
    return {
      standard,
      level: enumCell({ approvals: level }, 'approvals', APPROVAL_LEVELS),
      reference: reference.join(':'),
    };
  });

export const products = {
  area: 'catalog',
  resource: productResource,
  required: ['sku'],
  columns: [
    'sku',
    ...localizedColumns('name'),
    'brand',
    'category',
    ...localizedColumns('short_description'),
    ...localizedColumns('description'),
    'barcode',
    'oem_numbers',
    'alternative_numbers',
    'price',
    'sale_price',
    'availability',
    'stock',
    'package_size',
    'attributes',
    'approvals',
    'status',
  ],
  key: (row) => row.sku,
  find: findBySku,
  async build(row, doc) {
    if (!doc) for (const column of ['brand', 'category']) requireCell(row, column);
    const stock = numberCell(row, 'stock', { integer: true });
    return compact({
      sku: row.sku,
      name: localizedCells(row, 'name', doc?.name),
      shortDescription: localizedCells(row, 'short_description', doc?.shortDescription),
      description: localizedCells(row, 'description', doc?.description),
      brand: row.brand ? (await brandByRef(row.brand))._id : undefined,
      category: row.category ? (await categoryByRef(row.category))._id : undefined,
      barcode: row.barcode || undefined,
      oemNumbers: splitList(row.oem_numbers),
      alternativeNumbers: splitList(row.alternative_numbers),
      priceTetri: priceCell(row, 'price'),
      salePriceTetri: priceCell(row, 'sale_price'),
      availability: enumCell(row, 'availability', AVAILABILITY),
      stock,
      trackStock: stock === undefined ? undefined : true,
      packageSize: row.package_size || undefined,
      attributes: attributeCell(row, doc?.attributes),
      approvals: approvalsCell(row),
      status: enumCell(row, 'status', PUBLISH_STATUSES),
    });
  },
  rows: productRows('-relatedProducts -alternatives -images', (product) => ({
    sku: product.sku,
    ...localizedOut('name', product.name),
    brand: product.brand?.slug,
    category: product.category?.slug?.en,
    ...localizedOut('short_description', product.shortDescription),
    ...localizedOut('description', product.description),
    barcode: product.barcode,
    oem_numbers: product.oemNumbers.join('; '),
    alternative_numbers: product.alternativeNumbers.join('; '),
    price: priceOut(product.priceTetri),
    sale_price: priceOut(product.salePriceTetri),
    availability: product.availability,
    stock: product.trackStock ? product.stock : '',
    package_size: product.packageSize,
    attributes: product.attributes.map(({ key, value }) => `${key}=${[value].flat().join(' + ')}`).join('; '),
    approvals: product.approvals
      .map(({ standard, level, reference }) => [standard, level, reference].filter(Boolean).join(':'))
      .join('; '),
    status: product.status,
  })),
};

/** Narrow datasets that only touch a few columns of existing products. */
const productUpdate = (columns, build, select, map) => ({
  area: 'catalog',
  resource: productResource,
  required: ['sku'],
  updateOnly: true,
  columns,
  key: (row) => row.sku,
  find: findBySku,
  build,
  rows: productRows(select, map),
});

export const prices = productUpdate(
  ['sku', 'price', 'sale_price'],
  (row) => compact({ priceTetri: priceCell(row, 'price'), salePriceTetri: priceCell(row, 'sale_price') }),
  'sku priceTetri salePriceTetri',
  (product) => ({
    sku: product.sku,
    price: priceOut(product.priceTetri),
    sale_price: priceOut(product.salePriceTetri),
  }),
);
export const inventory = productUpdate(
  ['sku', 'stock', 'low_stock_threshold', 'availability'],
  (row) => {
    const stock = numberCell(row, 'stock', { integer: true });
    return compact({
      stock,
      trackStock: stock === undefined ? undefined : true,
      lowStockThreshold: numberCell(row, 'low_stock_threshold', { integer: true }),
      availability: enumCell(row, 'availability', AVAILABILITY),
    });
  },
  'sku stock lowStockThreshold availability trackStock',
  (product) => ({
    sku: product.sku,
    stock: product.trackStock ? product.stock : '',
    low_stock_threshold: product.lowStockThreshold,
    availability: product.availability,
  }),
);
export const oem = productUpdate(
  ['sku', 'oem_numbers', 'alternative_numbers'],
  (row, doc) => {
    const merge = (current, cell) => (cell ? [...new Set([...current, ...splitList(cell)])] : undefined);
    return compact({
      oemNumbers: merge(doc.oemNumbers, row.oem_numbers),
      alternativeNumbers: merge(doc.alternativeNumbers, row.alternative_numbers),
    });
  },
  'sku oemNumbers alternativeNumbers',
  (product) => ({
    sku: product.sku,
    oem_numbers: product.oemNumbers.join('; '),
    alternative_numbers: product.alternativeNumbers.join('; '),
  }),
);
