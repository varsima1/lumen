import { mongoProvider } from './providers/mongoProvider.js';

/** Single place to switch the search backend. */
export const searchProvider = mongoProvider;
