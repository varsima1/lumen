import './role.js';
import { env } from './env.js';
import { connectDatabase, disconnectDatabase } from '@lumen/server-core/config/database';
import { migrate } from './migrations.js';

await connectDatabase(env.MONGODB_URI);
await migrate();
console.log('The database is up to date.');
await disconnectDatabase();
