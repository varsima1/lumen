import mongoose from 'mongoose';
import { afterAll, beforeAll } from 'vitest';
import { connectDatabase, disconnectDatabase } from '../src/config/database.js';

/** Connects the file to an empty database of its own. */
export function useEmptyDatabase(name) {
  beforeAll(async () => {
    await connectDatabase(process.env.MONGODB_URI.replace(/_core$/, `_core_${name}`));
    await mongoose.connection.dropDatabase();
  });
  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await disconnectDatabase();
  });
  return (collection) => mongoose.connection.db.collection(collection);
}
