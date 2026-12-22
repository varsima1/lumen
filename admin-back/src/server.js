import './config/role.js';
import { env } from './config/env.js';
import { connectDatabase, disconnectDatabase } from '@lumen/server-core/config/database';
import { listen } from '@lumen/server-core/config/listen';
import { createApp } from './app.js';
import { migrate } from './config/migrations.js';
import { startJobs, stopJobs } from './jobs/index.js';

await connectDatabase(env.MONGODB_URI);
await migrate();

listen(createApp(), {
  port: env.PORT,
  name: 'Lumen admin API',
  onShutdown() {
    stopJobs();
    return disconnectDatabase();
  },
});
startJobs();
