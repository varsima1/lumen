import { logger } from '@lumen/server-core/config/logger';

/**
 * Side effects of a request that is already saved. Their failure is logged only: an error answer
 * would make the visitor send the same request twice.
 */
export function afterResponse(...tasks) {
  for (const task of tasks)
    Promise.resolve(task).catch((error) => logger.error({ err: error }, 'Follow-up work failed'));
}
