import { Schema } from 'mongoose';
import { defineModel } from '../../common/model.js';
import { localizedText, seoFields } from '../../common/localized.js';
import { publishable, sampleFlag, softDelete } from '../../common/plugins.js';
import { mediaRef } from '../media/media.model.js';

const brandSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120, unique: true },
    slug: { type: String, required: true, unique: true, match: /^[a-z0-9-]+$/ },
    logo: mediaRef,
    country: { type: String, trim: true, maxlength: 80, default: '' },
    website: { type: String, trim: true, maxlength: 300, default: '', match: /^(https?:\/\/.+)?$/ },
    description: localizedText(),
    featured: { type: Boolean, default: false },
    order: { type: Number, default: 0 },
    seo: seoFields(),
  },
  { timestamps: true },
);
brandSchema.plugin(softDelete);
brandSchema.plugin(publishable);
brandSchema.plugin(sampleFlag);

export const Brand = defineModel('Brand', brandSchema, { publicView: 'public_brands' });
