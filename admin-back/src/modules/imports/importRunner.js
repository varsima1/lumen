/** Works through queued jobs row by row, with the same rules as the administration forms. */
import { setImmediate as yieldToEventLoop } from 'node:timers/promises';
import { AppError } from '@lumen/server-core/common/errors';
import { logger } from '@lumen/server-core/config/logger';
import { publishing } from '../../common/publish.js';
import { recordAudit } from '../audit/audit.model.js';
import { notifyStaff } from '../notifications/notification.service.js';
import { Admin } from '../staff/staff.models.js';
import { DATASETS } from './datasets/index.js';
import { restoreText } from './export.js';
import { ImportJob, ImportRow, previewKey } from './import.model.js';
import { RowError } from './values.js';

const MAX_STORED_ERRORS = 1000;
const BATCH = 100;

/** Applies one row through the same preparation, validation and hooks as the admin forms. */
async function applyRow(definition, row, { mode, dryRun, user }) {
  const existing = await definition.find(row, { dryRun });
  // Archived records stay as they are until somebody restores them.
  if (existing?.deletedAt)
    throw new RowError('archived', definition.required[0], row[definition.required[0]]);
  if (!existing && (definition.updateOnly || mode === 'update'))
    throw new RowError('not_found', definition.required[0], row[definition.required[0]]);
  if (existing && mode === 'create') return 'skipped';
  const { resource } = definition;
  const previous = existing?.toObject() ?? null;
  const doc = existing ?? new resource.model();
  const input = await definition.build(row, existing);
  doc.set(resource.prepare ? await resource.prepare(input, { doc, user, isNew: !existing }) : input);
  await doc.validate();
  if (!dryRun) {
    await doc.save();
    await resource.afterSave?.(doc, { previous, user, input });
  }
  return existing ? 'updated' : 'created';
}

function describeFailure(error) {
  if (error instanceof RowError) return [{ column: error.column, code: error.code, value: error.value }];
  if (error instanceof AppError)
    return Object.entries(error.fields ?? { '': error.code }).map(([column, code]) => ({ column, code }));
  if (error.name === 'ValidationError')
    return Object.entries(error.errors).map(([column, issue]) => ({
      column,
      code: /^[a-z_]+$/.test(issue.message) ? issue.message : issue.kind,
    }));
  if (error.code === 11000)
    return [{ column: Object.keys(error.keyPattern ?? {})[0], code: 'already_exists' }];
  if (error.name === 'CastError') return [{ column: error.path, code: 'invalid' }];
  logger.error({ err: error }, 'Unexpected import row failure');
  return [{ column: '', code: 'internal_error' }];
}

async function runJob(job) {
  const definition = DATASETS[job.dataset];
  const user = await Admin.findById(job.user).populate('role').lean();
  const positions = [...job.mapping].map(([column, header]) => [column, job.headers.indexOf(header)]);
  const seen = new Set();
  const counts = { created: 0, updated: 0, skipped: 0, failed: 0 };
  const errors = [];

  for (let start = 0; start < job.total; start += BATCH) {
    const rows = await ImportRow.find({ job: job._id, index: { $gte: start, $lt: start + BATCH } })
      .sort({ index: 1 })
      .lean();
    for (const { index, cells } of rows) {
      const row = Object.fromEntries(
        positions.map(([column, position]) => [column, restoreText(cells[position] ?? '')]),
      );
      const rowNumber = index + 2; // One-based, after the header row, as shown in Excel.
      try {
        const key = definition.key(row);
        if (seen.has(key)) throw new RowError('duplicate_in_file', definition.required[0], key);
        seen.add(key);
        counts[await applyRow(definition, row, { mode: job.mode, dryRun: job.dryRun, user })] += 1;
      } catch (error) {
        counts.failed += 1;
        for (const issue of describeFailure(error))
          if (errors.length < MAX_STORED_ERRORS) errors.push({ row: rowNumber, ...issue });
      }
    }
    await ImportJob.updateOne({ _id: job._id }, { processed: Math.min(start + BATCH, job.total), counts });
    await yieldToEventLoop();
  }
  await ImportJob.updateOne(
    { _id: job._id },
    {
      status: 'completed',
      counts,
      rowErrors: errors,
      finishedAt: new Date(),
      previewed: job.dryRun ? previewKey(job) : null,
    },
  );
  if (job.dryRun) return;
  await recordAudit(user, {
    action: 'import',
    resource: job.dataset,
    targetId: job.id,
    label: `${job.filename}: +${counts.created} ~${counts.updated} !${counts.failed}`,
  });
  if (counts.failed)
    await notifyStaff({
      type: 'import_failed',
      permission: 'imports:read',
      params: { file: job.filename, failed: counts.failed },
      link: `/imports/${job.id}`,
    });
}

let draining = false;
/** Processes queued jobs one at a time; safe to call repeatedly. */
export async function drainQueue() {
  if (draining) return;
  draining = true;
  try {
    for (;;) {
      const job = await ImportJob.findOneAndUpdate(
        { status: 'queued' },
        { status: 'running' },
        { sort: { updatedAt: 1 }, returnDocument: 'after' },
      );
      if (!job) break;
      try {
        await (job.dryRun ? runJob(job) : publishing(() => runJob(job)));
      } catch (error) {
        logger.error({ err: error, job: job.id }, 'Import failed');
        await ImportJob.updateOne(
          { _id: job._id },
          { status: 'failed', failure: 'internal_error', finishedAt: new Date() },
        );
        await notifyStaff({
          type: 'import_failed',
          permission: 'imports:read',
          params: { file: job.filename },
          link: `/imports/${job.id}`,
        });
      }
    }
  } finally {
    draining = false;
  }
}

/** Jobs interrupted by a restart are queued again. Row processing is idempotent in upsert mode. */
export async function resumeImports() {
  await ImportJob.updateMany({ status: 'running' }, { status: 'queued' });
  await ImportJob.updateMany({ status: 'parsing' }, { status: 'failed', failure: 'interrupted' });
  void drainQueue();
}
