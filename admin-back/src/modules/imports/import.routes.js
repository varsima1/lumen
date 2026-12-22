import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { AppError, forbidden, invalid, notFound } from '@lumen/server-core/common/errors';
import { isObjectId } from '@lumen/server-core/common/validators';
import { validateBody } from '@lumen/server-core/middleware/validate';
import { env } from '../../config/env.js';
import { permissionsOf, requirePermission } from '../auth/auth.middleware.js';
import { can } from '../staff/permissions.js';
import { DATASETS } from './datasets/index.js';
import { sender } from './export.js';
import { createImport, describeImport, listImports, queueImport } from './import.service.js';
import { IMPORT_MODES, ImportJob } from './import.model.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.MAX_UPLOAD_SIZE_MB * 1024 * 1024, files: 1 },
});
const runSchema = z.object({
  mapping: z.record(z.string(), z.string()),
  mode: z.enum(IMPORT_MODES, { error: 'required' }),
  dryRun: z.boolean().default(true),
});

function datasetFor(req, name, level) {
  const dataset = Object.hasOwn(DATASETS, name) ? DATASETS[name] : null;
  if (!dataset) throw invalid({ dataset: 'invalid' });
  if (!can(permissionsOf(req.user), `${dataset.area}:${level}`)) throw forbidden();
  return dataset;
}

async function assertJobAccess(req, _res, next) {
  const job = isObjectId(req.params.id)
    ? await ImportJob.findById(req.params.id).select('dataset').lean()
    : null;
  if (!job) throw notFound();
  datasetFor(req, job.dataset, req.method === 'GET' ? 'read' : 'write');
  next();
}

export const importRouter = Router();
const read = requirePermission('imports:read');
const write = requirePermission('imports:write');

importRouter.get('/', read, async (_req, res) => res.json({ data: await listImports() }));
importRouter.get('/template/:dataset', read, async (req, res) => {
  const { columns } = datasetFor(req, req.params.dataset, 'read');
  await sender(req.query.format)(res, `${req.params.dataset}-template`, columns, []);
});
importRouter.get('/export/:dataset', read, async (req, res) => {
  const { columns, rows } = datasetFor(req, req.params.dataset, 'read');
  await sender(req.query.format)(res, `lumen-${req.params.dataset}`, columns, rows());
});
importRouter.post('/', write, upload.single('file'), async (req, res) => {
  datasetFor(req, req.body.dataset, 'write');
  if (!req.file) throw new AppError(422, 'validation_failed', { fields: { file: 'required' } });
  res
    .status(201)
    .json({ data: await createImport({ dataset: req.body.dataset, file: req.file, user: req.user }) });
});
importRouter.get('/:id', read, assertJobAccess, async (req, res) =>
  res.json({ data: await describeImport(req.params.id) }),
);
importRouter.post('/:id/run', write, assertJobAccess, validateBody(runSchema), async (req, res) => {
  res.status(202).json({ data: await queueImport(req.params.id, req.body) });
});
importRouter.get('/:id/errors', read, assertJobAccess, async (req, res) => {
  const { rowErrors } = await ImportJob.findById(req.params.id).select('rowErrors').lean();
  await sender(req.query.format)(res, 'import-errors', ['row', 'column', 'code', 'value'], rowErrors);
});
