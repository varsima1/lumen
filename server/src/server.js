import './config/role.js';
import { env } from './config/env.js';
import { connectDatabase, disconnectDatabase } from '@lumen/server-core/config/database';
import { listen } from '@lumen/server-core/config/listen';
import { createApp } from './app.js';
import { checkDatabase } from './config/databaseChecks.js';

await connectDatabase(env.MONGODB_URI);
await checkDatabase();

listen(createApp(), { port: env.PORT, name: 'Lumen public API', onShutdown: disconnectDatabase });
