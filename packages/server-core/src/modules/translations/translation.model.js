import { Schema } from 'mongoose';
import { defineModel } from '../../common/model.js';
import { localized } from '../../common/localized.js';

/** Administrator overrides for interface strings bundled with the client. */
export const Translation = defineModel(
  'Translation',
  new Schema(
    {
      key: { type: String, required: true, unique: true, match: /^[\w.-]{1,160}$/ },
      value: localized({ maxlength: 4000 }),
    },
    { timestamps: true },
  ),
  { publicView: 'public_translations' },
);
