import { z } from 'zod';
import { isCalendarDate } from './dates.js';

const SAFE_LINK = /^(\/(?!\/)|https?:\/\/|tel:|mailto:|#)/i;

/** Only navigable, script-free link targets are accepted from administrators. */
export const isSafeLink = (value) => !value || SAFE_LINK.test(value);
export const linkField = {
  type: String,
  trim: true,
  maxlength: 500,
  default: '',
  validate: { validator: isSafeLink, message: 'invalid_link' },
};

const OBJECT_ID = /^[a-f\d]{24}$/i;
export const isObjectId = (value) => typeof value === 'string' && OBJECT_ID.test(value);
export const objectId = z.string().regex(OBJECT_ID, 'invalid_id');
export const phone = z
  .string()
  .trim()
  .regex(/^\+?[\d\s()-]{6,24}$/, 'invalid_phone');
export const optionalEmail = z
  .union([z.literal(''), z.email('invalid_email')])
  .optional()
  .default('');
export const isoDate = z.string().refine(isCalendarDate, 'invalid_date');
export const text = (max) => z.string().trim().max(max, 'too_long').optional().default('');
export const requiredText = (max) =>
  z.string({ error: 'required' }).trim().min(1, 'required').max(max, 'too_long');
