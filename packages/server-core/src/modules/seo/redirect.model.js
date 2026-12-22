import { Schema } from 'mongoose';
import { defineModel } from '../../common/model.js';

const redirectSchema = new Schema(
  {
    from: { type: String, required: true, unique: true, trim: true, maxlength: 300, match: /^\/[^\s]*$/ },
    to: { type: String, required: true, trim: true, maxlength: 300, match: /^\/(?!\/)[^\s]*$/ },
    permanent: { type: Boolean, default: true },
    automatic: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export const Redirect = defineModel('Redirect', redirectSchema, { publicView: 'public_redirects' });
