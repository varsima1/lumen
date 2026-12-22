/**
 * npm run seed                      installs system data and sample data
 * npm run seed -- --system-only     installs only what the application needs
 * npm run seed -- --remove-samples  deletes every record marked as sample data
 */
import '../config/role.js';
import { env } from '../config/env.js';
import { connectDatabase, disconnectDatabase } from '@lumen/server-core/config/database';
import { publishing } from '../common/publish.js';
import { migrate } from '../config/migrations.js';
import { rebuildDictionary } from '../modules/search/dictionary.js';
import { installSampleData, removeSampleData } from './sample.js';
import { installSystemData } from './system.js';

const flags = new Set(process.argv.slice(2));

async function seed() {
  await installSystemData();
  if (flags.has('--remove-samples')) return `Removed ${await removeSampleData()} sample records.`;
  if (flags.has('--system-only')) return 'System data is installed.';
  if (env.isProduction && !flags.has('--allow-production'))
    throw new Error('Refusing to add sample data in production.');
  return (await installSampleData())
    ? 'Sample data installed. Every record is marked isSample.'
    : 'Sample data already exists; nothing changed.';
}

try {
  await connectDatabase(env.MONGODB_URI);
  await migrate();
  console.log(await publishing(seed));
  await rebuildDictionary();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await disconnectDatabase();
}
