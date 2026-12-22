import { Schema } from 'mongoose';

/** Only hashes of session and reset tokens are stored. `ref` is the account model name. */
const tokenFields = (ref) => ({
  tokenHash: { type: String, required: true, unique: true },
  account: { type: Schema.Types.ObjectId, ref, required: true, index: true },
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
});

export const sessionSchema = (ref, extra = {}) =>
  new Schema(
    { ...tokenFields(ref), userAgent: { type: String, maxlength: 300 }, ...extra },
    { timestamps: true },
  );

export const passwordResetSchema = (ref) => new Schema(tokenFields(ref));
