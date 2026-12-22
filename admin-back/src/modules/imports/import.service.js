import { Worker } from 'node:worker_threads';
import { AppError, conflict, invalid, notFound } from '@lumen/server-core/common/errors';
import { DATASETS } from './datasets/index.js';
import { ImportJob, ImportRow, previewKey } from './import.model.js';
import { drainQueue } from './importRunner.js';

const MAX_ROWS = 50_000;

const normalizeHeader = (header) =>
  header
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');

function detectFormat(buffer, filename) {
  if (buffer.subarray(0, 4).equals(Buffer.from('PK\u0003\u0004', 'latin1'))) return 'xlsx';
  if (/\.csv$/i.test(filename) && !buffer.subarray(0, 4096).includes(0)) return 'csv';
  throw new AppError(415, 'unsupported_file_type');
}

function parseInWorker(buffer, format, onMessage) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./parseWorker.js', import.meta.url), {
      workerData: { buffer, format, maxRows: MAX_ROWS },
      resourceLimits: { maxOldGenerationSizeMb: 768 },
    });
    let chain = Promise.resolve();
    worker.on('message', (message) => {
      chain = chain.then(() => onMessage(message));
      chain.catch(reject);
    });
    worker.on('error', () => reject(new AppError(422, 'unreadable_file')));
    worker.on('exit', () => chain.then(resolve, reject));
  });
}

export async function createImport({ dataset, file, user }) {
  const definition = DATASETS[dataset];
  const format = detectFormat(file.buffer, file.originalname);
  const job = await ImportJob.create({ dataset, filename: file.originalname.slice(0, 200), user: user._id });
  try {
    await parseInWorker(file.buffer, format, async (message) => {
      if (message.type === 'error') throw new AppError(422, message.code);
      if (message.type === 'headers') {
        job.headers = message.headers;
        for (const column of definition.columns) {
          const header = message.headers.find((candidate) => normalizeHeader(candidate) === column);
          if (header) job.mapping.set(column, header);
        }
      }
      if (message.type === 'rows')
        await ImportRow.insertMany(
          message.rows.map((cells, index) => ({ job: job._id, index: message.start + index, cells })),
        );
      if (message.type === 'done') job.total = message.total;
    });
    if (!job.total) throw new AppError(422, 'empty_file');
  } catch (error) {
    await Promise.all([ImportJob.deleteOne({ _id: job._id }), ImportRow.deleteMany({ job: job._id })]);
    throw error;
  }
  job.status = 'ready';
  await job.save();
  return describeImport(job._id);
}

export async function describeImport(id) {
  const job = await ImportJob.findById(id).lean({ flattenMaps: true });
  if (!job) throw notFound();
  const preview = await ImportRow.find({ job: id }).sort({ index: 1 }).limit(10).select('cells').lean();
  const { columns, required, updateOnly = false } = DATASETS[job.dataset];
  const { previewed, ...details } = job;
  return {
    ...details,
    columns,
    required,
    updateOnly,
    previewed: Boolean(previewed),
    preview: preview.map(({ cells }) => cells),
  };
}

export const listImports = () =>
  ImportJob.find()
    .sort({ createdAt: -1 })
    .limit(30)
    .select('-rowErrors -headers -mapping -previewed')
    .populate('user', 'name')
    .lean();

/**
 * A real import needs a finished check of the same columns in the same mode, so that staff have seen
 * how many records it creates, changes and skips.
 */
export async function queueImport(id, { mapping, mode, dryRun }) {
  const job = await ImportJob.findById(id);
  if (!job) throw notFound();
  if (['parsing', 'queued', 'running'].includes(job.status)) throw new AppError(409, 'import_busy');
  const { columns, required } = DATASETS[job.dataset];
  const accepted = Object.entries(mapping ?? {}).filter(
    ([column, header]) => columns.includes(column) && job.headers.includes(header),
  );
  const missing = required.filter((column) => !accepted.some(([mapped]) => mapped === column));
  if (missing.length)
    throw invalid(Object.fromEntries(missing.map((column) => [`mapping.${column}`, 'required'])));
  const choice = { mapping: Object.fromEntries(accepted), mode };
  if (!dryRun && job.previewed !== previewKey(choice)) throw conflict('preview_required');
  job.set({
    ...choice,
    dryRun,
    previewed: null,
    status: 'queued',
    processed: 0,
    counts: {},
    rowErrors: [],
    failure: undefined,
    finishedAt: undefined,
  });
  await job.save();
  void drainQueue();
  return describeImport(id);
}
