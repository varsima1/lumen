import { logger } from '@lumen/server-core/config/logger';
import { CONTENT_REVISION, Revision } from '@lumen/server-core/common/revision';
import { localNow } from '@lumen/server-core/modules/bookings/schedule';
import { rollUpPopularity } from '../modules/analytics/popularity.js';
import { deleteAuditBefore } from '../modules/audit/audit.model.js';
import { drainQueue, resumeImports } from '../modules/imports/importRunner.js';
import { deliverMail, notifyStaff } from '../modules/notifications/notification.service.js';
import { rebuildDictionary } from '../modules/search/dictionary.js';
import { securityPolicy } from '../modules/security/policy.js';
import { missingContent } from '../modules/translations/missing.service.js';
import { notifyNewRequests } from './newRequests.js';

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const timers = [];

/** At most one reminder per day while published content lacks translations. */
async function remindMissingTranslations() {
  const { total } = await missingContent({ limit: 0 });
  const day = localNow().date;
  if (total)
    await notifyStaff({
      type: 'missing_translations',
      permission: 'translations:read',
      params: { total, day },
      link: '/translations',
      sourceKey: `missing-translations:${day}`,
    });
}

let indexedRevision;
/** The dictionary follows the catalog as soon as the content revision has moved. */
async function refreshDictionary() {
  const { value } = (await Revision.findById(CONTENT_REVISION).lean()) ?? {};
  if (value === indexedRevision) return;
  await rebuildDictionary();
  indexedRevision = value;
}

async function processRequests() {
  await notifyNewRequests();
  await deliverMail();
}

export const purgeAuditLog = async () => deleteAuditBefore((await securityPolicy()).auditRetentionDays);

/** Repeats a task without letting two runs of it overlap. */
function every(interval, task) {
  let running = false;
  const run = async () => {
    if (running) return;
    running = true;
    try {
      await task();
    } catch (error) {
      logger.error({ err: error, job: task.name }, 'Scheduled job failed');
    } finally {
      running = false;
    }
  };
  timers.push(setInterval(run, interval).unref());
}

export function startJobs() {
  resumeImports().catch((error) => logger.error({ err: error }, 'Import queue could not start'));
  every(15 * SECOND, processRequests);
  every(MINUTE, drainQueue);
  every(MINUTE, refreshDictionary);
  every(5 * MINUTE, rollUpPopularity);
  every(6 * 60 * MINUTE, remindMissingTranslations);
  every(60 * MINUTE, purgeAuditLog);
}

export const stopJobs = () => timers.splice(0).forEach(clearInterval);
