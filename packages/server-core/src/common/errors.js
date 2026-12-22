/** Expected, client-safe error. `code` is a stable key the client translates. */
export class AppError extends Error {
  constructor(status, code, { message, fields, details } = {}) {
    super(message ?? code);
    this.status = status;
    this.code = code;
    this.fields = fields;
    this.details = details;
  }
}

export const notFound = (code = 'not_found') => new AppError(404, code);
export const forbidden = (code = 'forbidden') => new AppError(403, code);
export const conflict = (code, details) => new AppError(409, code, { details });
export const invalid = (fields) => new AppError(422, 'validation_failed', { fields });
