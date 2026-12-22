import { Schema } from 'mongoose';
import { defineModel } from '../../common/model.js';
import { localized } from '../../common/localized.js';

const mediaSchema = new Schema(
  {
    kind: { type: String, enum: ['image', 'document'], required: true, index: true },
    filename: { type: String, required: true, trim: true, maxlength: 200 },
    alt: localized({ maxlength: 250 }),
    key: { type: String, required: true, unique: true },
    url: { type: String, required: true },
    mimeType: { type: String, required: true },
    size: Number,
    width: Number,
    height: Number,
    variants: [{ _id: false, width: Number, key: String, url: String }],
    folder: { type: String, trim: true, maxlength: 60, default: '' },
    isSample: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export const Media = defineModel('Media', mediaSchema, { publicView: 'public_media' });
export const mediaRef = { type: Schema.Types.ObjectId, ref: 'Media', default: null };

/** Fields the public site needs to render an image. */
export const MEDIA_SELECT = 'url alt width height variants kind filename size';
