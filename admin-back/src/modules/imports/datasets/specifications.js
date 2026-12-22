/** Technical data of vehicles and the free specification table of products. */
import { SPECIFICATION_TYPES, TRANSMISSIONS } from '@lumen/shared-contracts/enums';
import { LANGUAGES, pickText } from '@lumen/server-core/common/localized';
import { compact } from '@lumen/server-core/common/objects';
import { LIVE } from '@lumen/server-core/common/plugins';
import { Product } from '@lumen/server-core/modules/products/product.model';
import { VehicleSpecification } from '@lumen/server-core/modules/vehicles/vehicle.models';
import { productResource } from '../../products/product.resource.js';
import { specificationResource } from '../../vehicles/vehicle.resources.js';
import {
  dateCell,
  dateOut,
  enumCell,
  localizedCells,
  localizedColumns,
  localizedOut,
  requireCell,
  RowError,
} from '../values.js';
import { vehicleByNames } from './lookup.js';

/** An engine can have several of these, so their value is part of what identifies them. */
const REPEATABLE = ['oem_part', 'oil_standard', 'other'];
/** The first text a row provides, e.g. `value_en`. */
const textOf = (row, prefix) => LANGUAGES.map((lang) => row[`${prefix}_${lang}`]).find(Boolean) ?? '';
function requireText(row, prefix) {
  if (!textOf(row, prefix)) throw new RowError('required', `${prefix}_${LANGUAGES[0]}`);
}
/** Matches a stored translation in any language the row provides. */
const sameText = (row, prefix, stored) =>
  LANGUAGES.some((lang) => row[`${prefix}_${lang}`] && row[`${prefix}_${lang}`] === stored?.[lang]);

export const specifications = {
  area: 'vehicles',
  resource: specificationResource,
  required: ['make', 'model', 'generation', 'engine', 'type'],
  columns: [
    'make',
    'model',
    'generation',
    'engine',
    'engine_code',
    'type',
    'transmission',
    ...localizedColumns('value'),
    'source',
    'verified_at',
    'notes',
  ],
  key: (row) =>
    [
      row.make,
      row.model,
      row.generation,
      row.engine,
      row.engine_code,
      row.type,
      row.transmission,
      REPEATABLE.includes(row.type?.toLowerCase()) ? textOf(row, 'value') : '',
    ]
      .join('|')
      .toLowerCase(),
  async find(row) {
    for (const column of specifications.required) requireCell(row, column);
    const { engine } = await vehicleByNames(row);
    row.refs = {
      engine: engine._id,
      type: enumCell(row, 'type', SPECIFICATION_TYPES),
      transmission: enumCell(row, 'transmission', TRANSMISSIONS) ?? '',
    };
    const stored = await VehicleSpecification.find(row.refs);
    return REPEATABLE.includes(row.refs.type)
      ? stored.find(({ value }) => sameText(row, 'value', value))
      : stored[0];
  },
  build(row, doc) {
    if (!doc) requireText(row, 'value');
    return compact({
      ...row.refs,
      value: localizedCells(row, 'value', doc?.value),
      source: row.source || undefined,
      verifiedAt: dateCell(row, 'verified_at'),
      notes: row.notes || undefined,
    });
  },
  async *rows() {
    const path = { path: 'generation', populate: { path: 'model', populate: 'make' } };
    const stored = VehicleSpecification.find().populate({ path: 'engine', populate: path }).lean().cursor();
    for await (const { engine, ...item } of stored) {
      if (!engine || engine.deletedAt) continue;
      const { generation } = engine;
      yield {
        make: generation.model.make.name,
        model: generation.model.name,
        generation: generation.name,
        engine: engine.name,
        engine_code: engine.code,
        type: item.type,
        transmission: item.transmission,
        ...localizedOut('value', item.value),
        source: item.source,
        verified_at: dateOut(item.verifiedAt),
        notes: item.notes,
      };
    }
  },
};

/** One row per line of the specification table. The label decides which line changes. */
export const productSpecifications = {
  area: 'catalog',
  resource: productResource,
  required: ['sku'],
  updateOnly: true,
  columns: ['sku', ...localizedColumns('label'), ...localizedColumns('value')],
  key: (row) => `${row.sku}|${textOf(row, 'label').toLowerCase()}`,
  find: (row) => Product.findOne({ sku: requireCell(row, 'sku') }).select('+search.codes +search.tokens'),
  build(row, doc) {
    for (const prefix of ['label', 'value']) requireText(row, prefix);
    const lines = doc.toObject().specifications;
    const position = lines.findIndex(({ label }) => sameText(row, 'label', label));
    const line = lines[position];
    const next = {
      label: localizedCells(row, 'label', line?.label),
      value: localizedCells(row, 'value', line?.value),
    };
    return { specifications: line ? lines.with(position, next) : [...lines, next] };
  },
  async *rows() {
    const products = Product.find({ ...LIVE, 'specifications.0': { $exists: true } })
      .select('sku specifications')
      .lean()
      .cursor();
    for await (const { sku, specifications: lines } of products)
      for (const { label, value } of lines)
        if (pickText(label)) yield { sku, ...localizedOut('label', label), ...localizedOut('value', value) };
  },
};
