import { REQUEST_TYPES } from '@lumen/shared-contracts/enums';
import { z } from 'zod';
import { LANGUAGES } from '@lumen/server-core/common/localized';
import {
  isoDate,
  objectId,
  optionalEmail,
  phone,
  requiredText,
  text,
} from '@lumen/server-core/common/validators';

const lang = z.enum(LANGUAGES).default('ka');
const vehicleSchema = z
  .object({
    label: text(200),
    generation: objectId.nullish(),
    engine: objectId.nullish(),
    year: z.number().int().min(1950).max(2100).nullish(),
  })
  .default({ label: '' });

export const inquirySchema = z
  .object({
    type: z.enum(REQUEST_TYPES).default('inquiry'),
    name: requiredText(120),
    phone,
    email: optionalEmail,
    message: text(3000),
    vehicle: vehicleSchema,
    lang,
    items: z
      .array(
        z.object({
          product: objectId,
          variant: objectId.nullish(),
          quantity: z.number().int().min(1).max(999),
        }),
      )
      .max(60)
      .default([]),
  })
  .refine((data) => data.type !== 'inquiry' || data.items.length > 0, {
    path: ['items'],
    message: 'required',
  });

export const bookingSchema = z.object({
  service: objectId,
  date: isoDate,
  startMinute: z.number({ error: 'required' }).int().min(0).max(1440),
  vehicle: vehicleSchema,
  name: requiredText(120),
  phone,
  message: text(2000),
  lang,
});

export const availabilitySchema = z.object({ service: objectId, date: isoDate });
export const eventSchema = z.object({
  metric: z.enum(['category_view', 'vehicle_selected']),
  subject: objectId,
});
