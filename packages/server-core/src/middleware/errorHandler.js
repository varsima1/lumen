import mongoose from 'mongoose';
import { AppError, notFound } from '../common/errors.js';
import { logger } from '../config/logger.js';

const VALIDATOR_CODES = {
  required: 'required',
  enum: 'invalid',
  maxlength: 'too_long',
  minlength: 'too_short',
  min: 'too_small',
  max: 'too_large',
};

function fromMongoose(error) {
  if (error instanceof mongoose.Error.ValidationError) {
    const fields = {};
    for (const [path, issue] of Object.entries(error.errors)) {
      if (issue instanceof mongoose.Error.ValidationError) continue;
      const custom = /^[a-z_]+$/.test(issue.message) ? issue.message : 'invalid';
      fields[path] = issue.name === 'CastError' ? 'invalid' : (VALIDATOR_CODES[issue.kind] ?? custom);
    }
    return new AppError(422, 'validation_failed', { fields });
  }
  if (error instanceof mongoose.Error.CastError) return new AppError(400, 'invalid_identifier');
  if (error.code === 11000) {
    const fields = Object.fromEntries(
      Object.keys(error.keyPattern ?? {}).map((key) => [key, 'already_exists']),
    );
    return new AppError(409, 'already_exists', { fields });
  }
  return null;
}

function normalize(error) {
  if (error instanceof AppError) return error;
  // Matched by name, so that only the admin API depends on multer.
  if (error.name === 'MulterError') {
    return new AppError(413, error.code === 'LIMIT_FILE_SIZE' ? 'file_too_large' : 'invalid_upload');
  }
  if (error.type === 'entity.too.large') return new AppError(413, 'body_too_large');
  if (error.type === 'entity.parse.failed') return new AppError(400, 'malformed_request');
  return fromMongoose(error);
}

export const apiNotFound = () => {
  throw notFound('route_not_found');
};

// Express recognises error handlers by their four parameters.
export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  const known = normalize(error);
  if (!known) logger.error({ err: error, method: req.method, path: req.path }, 'Unhandled request error');
  const { status, code, fields, details } = known ?? new AppError(500, 'internal_error');
  res.status(status).json({ error: { code, fields, details } });
}
