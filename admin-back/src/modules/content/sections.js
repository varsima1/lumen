import { ICON_NAMES } from '@lumen/shared-contracts/icons';
import { SECTION_LIMITS as LIMITS, SECTION_TYPES } from '@lumen/shared-contracts/sections';
import { invalid } from '@lumen/server-core/common/errors';
import { LANGUAGES } from '@lumen/server-core/common/localized';
import { isObjectId, isSafeLink } from '@lumen/server-core/common/validators';

function cleanValue(type, value, path) {
  if (typeof type === 'object') {
    return (Array.isArray(value) ? value : [])
      .slice(0, LIMITS.items)
      .map((item, index) => cleanFields(type, item, `${path}.${index}`));
  }
  switch (type) {
    case 'boolean':
      return value === true;
    case 'number':
      return Math.min(Math.max(Number.parseInt(value, 10) || 0, 0), 24) || undefined;
    case 'icon':
      return ICON_NAMES.includes(value) ? value : 'check';
    case 'link':
      if (!isSafeLink(value)) throw invalid({ [path]: 'invalid_link' });
      return String(value ?? '').slice(0, 500);
    case 'image': {
      const id = String(value?._id ?? value ?? '');
      return isObjectId(id) ? id : null;
    }
    default:
      return Object.fromEntries(
        LANGUAGES.map((lang) => [lang, String(value?.[lang] ?? '').slice(0, LIMITS[type])]),
      );
  }
}

/** Keeps the defined fields only, so page content cannot carry markup or scripts. */
const cleanFields = (fields, data, path) =>
  Object.fromEntries(
    Object.entries(fields).map(([key, type]) => [key, cleanValue(type, data?.[key], `${path}.${key}`)]),
  );

export function cleanSections(sections) {
  if (!Array.isArray(sections) || sections.length > LIMITS.sections)
    throw invalid({ draftSections: 'invalid' });
  return sections.map((section, index) => {
    const fields = Object.hasOwn(SECTION_TYPES, section?.type ?? '') ? SECTION_TYPES[section.type] : null;
    if (!fields) throw invalid({ [`draftSections.${index}.type`]: 'invalid' });
    return {
      id: String(section.id ?? `section-${index}`).slice(0, 40),
      type: section.type,
      visible: section.visible !== false,
      data: cleanFields(fields, section.data, `draftSections.${index}.data`),
    };
  });
}
