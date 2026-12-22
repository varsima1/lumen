import { Schema } from 'mongoose';
import { defineModel } from '../../common/model.js';
import { localized, localizedText, seoFields } from '../../common/localized.js';
import { localizedSlug, publishable, sampleFlag, softDelete } from '../../common/plugins.js';
import { mediaRef } from '../media/media.model.js';

const serviceSchema = new Schema(
  {
    name: localized({ required: true }),
    summary: localized({ maxlength: 400 }),
    description: localizedText(),
    includes: [localized()],
    icon: { type: String, trim: true, maxlength: 40, default: 'wrench' },
    image: mediaRef,
    durationMinutes: { type: Number, min: 10, max: 600, default: 60 },
    priceFromTetri: { type: Number, min: 0, default: null },
    bookable: { type: Boolean, default: true },
    featured: { type: Boolean, default: false },
    order: { type: Number, default: 0 },
    seo: seoFields(),
  },
  { timestamps: true },
);
serviceSchema.plugin(localizedSlug);
serviceSchema.plugin(softDelete);
serviceSchema.plugin(publishable);
serviceSchema.plugin(sampleFlag);

export const Service = defineModel('Service', serviceSchema, { publicView: 'public_services' });
