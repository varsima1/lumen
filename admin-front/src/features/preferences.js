import { createPersistentStore } from '@lumen/shared-utils/persistentStore';

/** Interface language of the panel. Empty until chosen; then the document language applies. */
export const languageStore = createPersistentStore('admin.language', '');
export const sidebarStore = createPersistentStore('admin.sidebarOpen', true);
export const densityStore = createPersistentStore('admin.tableDensity', 'comfortable');
/** Columns hidden by the user, per resource. Absent resources use the defaults of their definition. */
export const hiddenColumnsStore = createPersistentStore('admin.hiddenColumns', {});
/** `ka`, `en`, `ru` or `all` for side-by-side editing. */
export const contentLanguageStore = createPersistentStore('admin.contentLanguage', 'all');
