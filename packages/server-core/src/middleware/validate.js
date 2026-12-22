import { invalid } from '../common/errors.js';

/** Parses `req.body` with a zod schema and exposes the typed result. */
export const validateBody = (schema) => (req, _res, next) => {
  const result = schema.safeParse(req.body ?? {});
  if (!result.success) {
    const fields = {};
    for (const issue of result.error.issues) {
      const path = issue.path.join('.') || '_';
      fields[path] ??= /^[a-z_]+$/.test(issue.message) ? issue.message : 'invalid';
    }
    throw invalid(fields);
  }
  req.body = result.data;
  next();
};
