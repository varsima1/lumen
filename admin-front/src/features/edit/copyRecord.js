import { getPath, setPath } from '@/features/form/fieldTypes.js';

/** Identify one record, so a copy needs new ones. */
const UNIQUE = new Set(['slug', 'sku', 'barcode', 'key', 'email']);

function clean(fields, record) {
  for (const field of fields) {
    if (UNIQUE.has(field.name)) setPath(record, field.name, undefined);
    if (field.type !== 'list') continue;
    for (const item of getPath(record, field.name) ?? []) {
      delete item._id;
      if (field.fields.some(({ name }) => name === 'sku')) clean(field.fields, item);
    }
  }
}

/** Starting values of a duplicate: a draft without anything that has to be unique. */
export function copyRecord(sections, source) {
  const record = structuredClone(source);
  delete record._id;
  delete record.isSample;
  if (record.status === 'published') record.status = 'draft';
  sections.forEach(({ fields }) => clean(fields, record));
  return record;
}
