import { createPersistentStore } from '@lumen/shared-utils/persistentStore';

/** 'granted', 'denied' or null while the visitor has not answered. */
export const consentStore = createPersistentStore('analytics-consent', null);
