import {
  COMPATIBILITY_STATUSES,
  DRIVETRAINS,
  SOURCE_TYPES,
  TRANSMISSIONS,
} from '@lumen/shared-contracts/enums';
import { compact } from '@lumen/server-core/common/objects';
import { Compatibility } from '@lumen/server-core/modules/compatibility/compatibility.model';
import { Product } from '@lumen/server-core/modules/products/product.model';
import { compatibilityResource } from '../../compatibility/compatibility.resource.js';
import { dateCell, dateOut, enumCell, enumListCell, numberCell, requireCell } from '../values.js';
import { lookup, vehicleByNames } from './lookup.js';

export const compatibility = {
  area: 'vehicles',
  resource: compatibilityResource,
  required: ['sku', 'make', 'model', 'generation', 'status'],
  columns: [
    'sku',
    'make',
    'model',
    'generation',
    'engine',
    'all_engines',
    'year_from',
    'year_to',
    'transmissions',
    'drivetrains',
    'status',
    'source_type',
    'source_reference',
    'verified_at',
    'admin_notes',
  ],
  key: (row) =>
    [row.sku, row.make, row.model, row.generation, row.engine, row.year_from].join('|').toLowerCase(),
  async find(row) {
    for (const column of compatibility.required) requireCell(row, column);
    const product = await lookup(Product, { sku: row.sku }, 'sku', row.sku);
    const { generation, engine } = await vehicleByNames(row);
    row.refs = {
      product: product._id,
      generation: generation._id,
      engine: engine?._id ?? null,
      yearFrom: numberCell(row, 'year_from', { integer: true }) ?? null,
    };
    return Compatibility.findOne(row.refs);
  },
  build(row) {
    return compact({
      ...row.refs,
      allEngines: /^(true|yes|1)$/i.test(row.all_engines ?? ''),
      yearTo: numberCell(row, 'year_to', { integer: true }),
      transmissions: enumListCell(row, 'transmissions', TRANSMISSIONS),
      drivetrains: enumListCell(row, 'drivetrains', DRIVETRAINS),
      status: enumCell(row, 'status', COMPATIBILITY_STATUSES),
      sourceType: enumCell(row, 'source_type', SOURCE_TYPES),
      sourceReference: row.source_reference || undefined,
      verifiedAt: dateCell(row, 'verified_at'),
      adminNotes: row.admin_notes || undefined,
    });
  },
  async *rows() {
    for await (const item of Compatibility.find()
      .populate(['product', 'make', 'model', 'generation', 'engine'])
      .lean()
      .cursor()) {
      yield {
        sku: item.product?.sku,
        make: item.make?.name,
        model: item.model?.name,
        generation: item.generation?.name,
        engine: item.engine?.name ?? '',
        all_engines: item.allEngines,
        year_from: item.yearFrom ?? '',
        year_to: item.yearTo ?? '',
        transmissions: item.transmissions.join('; '),
        drivetrains: item.drivetrains.join('; '),
        status: item.status,
        source_type: item.sourceType,
        source_reference: item.sourceReference,
        verified_at: dateOut(item.verifiedAt),
        admin_notes: item.adminNotes,
      };
    }
  },
};
