/**
 * Conversion between API records and form values. A field is `{ name, type, ... }`; names may be
 * dotted paths. `list` fields contain nested `fields`, so the conversion is recursive.
 */
import { LANGUAGE_CODES } from '@lumen/shared-contracts/languages';

const TBILISI = '+04:00';
export const getPath = (source, path) => path.split('.').reduce((node, key) => node?.[key], source);
export function setPath(target, path, value) {
  const keys = path.split('.');
  const last = keys.pop();
  let node = target;
  for (const key of keys) node = node[key] ??= {};
  node[last] = value;
  return target;
}

const id = (value) => value?._id ?? value ?? null;
const same = { read: (value) => value ?? '', write: (value) => value };
const localized = {
  read: (value) => Object.fromEntries(LANGUAGE_CODES.map((code) => [code, value?.[code] ?? ''])),
  write: (value) => value,
};
const number = {
  read: (value) => (value === null || value === undefined ? '' : String(value)),
  write: (value) => (value === '' ? null : Number(String(value).replace(',', '.'))),
};
const boolean = { read: (value) => Boolean(value), write: Boolean };
const array = { read: (value) => value ?? [], write: (value) => value };
const localTime = (value) => new Date(new Date(value).getTime() + 4 * 3_600_000).toISOString();

const TYPES = {
  text: same,
  localized,
  boolean,
  number,
  array,
  price: {
    read: (value) => (value === null || value === undefined ? '' : (value / 100).toFixed(2)),
    write: (value) => (value === '' ? null : Math.round(Number(String(value).replace(',', '.')) * 100)),
  },
  date: {
    read: (value) => (value ? localTime(value).slice(0, 10) : ''),
    write: (value) => (value ? `${value}T00:00:00${TBILISI}` : null),
  },
  datetime: {
    read: (value) => (value ? localTime(value).slice(0, 16) : ''),
    write: (value) => (value ? `${value}:00${TBILISI}` : null),
  },
  time: {
    read: (value) =>
      Number.isFinite(value)
        ? `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`
        : '',
    write: (value) =>
      value ? value.split(':').reduce((hours, minutes) => Number(hours) * 60 + Number(minutes)) : null,
  },
  select: { read: (value) => value ?? '', write: (value) => value ?? '' },
  /** Records stay populated in the form so their labels and pictures can be shown. */
  record: { read: (value) => value ?? null, write: id },
  records: { read: (value) => value ?? [], write: (value) => value.map(id) },
  attributes: {
    read: (value) => Object.fromEntries((value ?? []).map((item) => [item.key, item.value])),
    write: (value) =>
      Object.entries(value)
        .filter(([, item]) => item !== '' && item !== null && item !== undefined)
        .map(([key, item]) => ({ key, value: item })),
  },
};
const KIND_OF = {
  textarea: 'text',
  email: 'text',
  link: 'text',
  slug: 'text',
  password: 'text',
  note: 'text',
  icon: 'text',
  color: 'text',
  plainDate: 'text',
  localizedArea: 'localized',
  markdown: 'localized',
  reference: 'record',
  media: 'record',
  document: 'record',
  references: 'records',
  mediaList: 'records',
  tags: 'array',
  multiselect: 'array',
  permissions: 'array',
};

const kindOf = (field) => TYPES[KIND_OF[field.type] ?? field.type];

export function readFields(fields, record) {
  const values = {};
  for (const field of fields) {
    const raw = field.initial && record ? field.initial(record) : getPath(record, field.name);
    const value = raw === undefined ? field.default : raw;
    if (field.type === 'list')
      setPath(
        values,
        field.name,
        (value ?? []).map((item) => readFields(field.fields, item)),
      );
    else if (field.type === 'localizedList')
      setPath(
        values,
        field.name,
        (value ?? []).map((item) => ({ text: localized.read(item) })),
      );
    else if (field.type === 'sections') setPath(values, field.name, value ?? []);
    else setPath(values, field.name, kindOf(field).read(value));
  }
  // Sub-documents keep their identity, so existing variants are updated instead of replaced.
  if (record?._id && !values._id) values._id = record._id;
  return values;
}

export function writeFields(fields, values) {
  const record = {};
  for (const field of fields) {
    if (field.virtual) continue;
    const value = getPath(values, field.name);
    if (field.type === 'list')
      setPath(
        record,
        field.name,
        value.map((item) => ({ ...writeFields(field.fields, item), ...(item._id && { _id: item._id }) })),
      );
    else if (field.type === 'localizedList')
      setPath(
        record,
        field.name,
        value.map(({ text }) => text),
      );
    else if (field.type === 'sections') setPath(record, field.name, value);
    else setPath(record, field.name, kindOf(field).write(value));
  }
  return record;
}

/** Only top-level properties that differ are sent, so parallel edits do not overwrite each other. */
export function changedRecord(fields, values, initialValues) {
  const before = writeFields(fields, initialValues);
  return Object.fromEntries(
    Object.entries(writeFields(fields, values)).filter(
      ([key, value]) => JSON.stringify(value) !== JSON.stringify(before[key]),
    ),
  );
}
