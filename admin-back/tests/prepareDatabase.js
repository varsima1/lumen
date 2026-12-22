/**
 * Empties a test database and installs system and sample data. Used by the global set-up of this
 * suite and, as a separate process, by the suite of the public server.
 */
import { env } from '../src/config/env.js';
import { rm } from 'node:fs/promises';
import mongoose from 'mongoose';
import { connectDatabase, disconnectDatabase } from '@lumen/server-core/config/database';
import { publishing } from '../src/common/publish.js';
import { migrate } from '../src/config/migrations.js';
import { rebuildDictionary } from '../src/modules/search/dictionary.js';
import { installSampleData } from '../src/seeds/sample.js';

await connectDatabase(env.MONGODB_URI);
if (!/^lumen_automotive_test(_[a-z]+)*$/.test(mongoose.connection.name))
  throw new Error('Refusing to empty a database whose name does not start with "lumen_automotive_test".');
await mongoose.connection.dropDatabase();
await rm(env.uploadDir, { recursive: true, force: true });
await migrate();
await publishing(installSampleData);
await rebuildDictionary();
await disconnectDatabase();
