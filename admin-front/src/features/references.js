/** How records of each resource appear in reference fields, filters and tables. */
const years = ({ yearFrom, yearTo }) => (yearFrom ? ` (${yearFrom}–${yearTo ?? ''})` : '');
const generationLabel = (record) =>
  [record.model?.make?.name, record.model?.name, record.name].filter(Boolean).join(' ') + years(record);

const LABELS = {
  'vehicle-generations': generationLabel,
  'vehicle-engines': (record) => [record.name, record.code].filter(Boolean).join(' · '),
};
const HINTS = {
  products: (record) => record.sku,
  'vehicle-models': (record) => record.make?.name,
  'vehicle-generations': (record) => record.code,
  'vehicle-engines': (record) => (record.generation?.model ? generationLabel(record.generation) : undefined),
};

export const recordLabel = (resource, record, pick) =>
  LABELS[resource]?.(record) ??
  (pick(record.name ?? record.title ?? record.question) || record.key || record.number || record.sku || '—');
export const toOption = (resource, record, pick) => ({
  value: record._id,
  label: recordLabel(resource, record, pick),
  hint: HINTS[resource]?.(record),
  record,
});
