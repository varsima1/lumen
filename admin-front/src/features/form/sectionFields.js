/** Server field types of page blocks mapped to form fields. */
const FIELD_TYPES = {
  text: 'localized',
  longText: 'localizedArea',
  markdown: 'markdown',
  link: 'link',
  image: 'media',
  boolean: 'boolean',
  number: 'number',
  icon: 'icon',
};
const WIDE = new Set(['localizedArea', 'markdown', 'media']);

export const sectionFields = (definition = {}) =>
  Object.entries(definition).map(([name, type]) =>
    typeof type === 'object'
      ? { name, type: 'list', fields: sectionFields(type), wide: true, columns: 'grid-cols-1' }
      : { name, type: FIELD_TYPES[type], wide: WIDE.has(FIELD_TYPES[type]) },
  );
