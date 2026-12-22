import { Schema } from 'mongoose';
import { defineModel } from '../../common/model.js';

/**
 * Snapshot of an unpublished page behind an opaque token. The admin API writes it; the public server
 * only looks up token hashes, so it never needs access to drafts. Expired snapshots are removed by
 * the TTL index with some delay, therefore readers check `expiresAt` themselves.
 */
export const PagePreview = defineModel(
  'PagePreview',
  new Schema(
    {
      tokenHash: { type: String, required: true, unique: true },
      page: { type: Schema.Types.Mixed, required: true },
      expiresAt: { type: Date, required: true, index: { expires: 0 } },
    },
    { minimize: false },
  ),
  { collection: 'page_previews', publicView: 'page_previews' },
);
