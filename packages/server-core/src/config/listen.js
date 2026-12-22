import { logger } from './logger.js';

const SHUTDOWN_TIMEOUT_MS = 10_000;

/** Starts the HTTP server and stops it cleanly on SIGINT and SIGTERM. */
export function listen(app, { port, name, onShutdown }) {
  const server = app.listen(port, (error) => {
    if (error) throw error;
    logger.info(`${name} listening on http://localhost:${port}`);
  });
  const shutdown = () => {
    server.close(async () => {
      await onShutdown();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), SHUTDOWN_TIMEOUT_MS).unref();
  };
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
  return server;
}
