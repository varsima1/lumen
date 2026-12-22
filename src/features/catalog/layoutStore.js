import { createPersistentStore } from '@lumen/shared-utils/persistentStore';

/** `grid` or `list`, remembered on this device. */
export const layoutStore = createPersistentStore('catalog-layout', 'grid');
