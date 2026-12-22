import { ATTRIBUTE_TYPES, POWERTRAINS } from '@lumen/shared-contracts/enums';
import { Schema } from 'mongoose';
import { defineModel } from '../../common/model.js';
import { localized, localizedText, seoFields } from '../../common/localized.js';
import { localizedSlug, publishable, sampleFlag, softDelete } from '../../common/plugins.js';
import { mediaRef } from '../media/media.model.js';

const attributeSchema = new Schema(
  {
    key: { type: String, required: true, match: /^[a-z][a-z0-9_]{1,40}$/ },
    label: localized({ required: true }),
    type: { type: String, enum: ATTRIBUTE_TYPES, default: 'text' },
    unit: { type: String, trim: true, maxlength: 20, default: '' },
    options: [{ _id: false, value: { type: String, required: true, trim: true }, label: localized() }],
    filterable: { type: Boolean, default: true },
    required: { type: Boolean, default: false },
  },
  { _id: false },
);

const categorySchema = new Schema(
  {
    name: localized({ required: true }),
    description: localizedText(),
    parent: { type: Schema.Types.ObjectId, ref: 'Category', default: null, index: true },
    ancestors: [{ type: Schema.Types.ObjectId, ref: 'Category', index: true }],
    image: mediaRef,
    icon: { type: String, trim: true, maxlength: 40, default: 'package' },
    order: { type: Number, default: 0 },
    featured: { type: Boolean, default: false },
    attributes: [attributeSchema],
    /** When true, products need compatibility evidence before they are shown as fitting a vehicle. */
    requiresCompatibility: { type: Boolean, default: true },
    /** Powertrains the category applies to; empty means every vehicle. */
    powertrains: [{ type: String, enum: POWERTRAINS }],
    seo: seoFields(),
  },
  { timestamps: true },
);
categorySchema.plugin(localizedSlug);
categorySchema.plugin(softDelete);
categorySchema.plugin(publishable);
categorySchema.plugin(sampleFlag);

export const Category = defineModel('Category', categorySchema, { publicView: 'public_categories' });
