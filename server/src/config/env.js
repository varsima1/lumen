import './role.js';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEnv, optional, smtpFields } from '@lumen/server-core/config/env';
import { z } from 'zod';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));

const values = loadEnv({
  root: ROOT,
  peerEnvFile: path.join(ROOT, '../admin-back/.env'),
  fields: {
    PORT: z.coerce.number().int().positive().default(5000),
    SESSION_TTL_HOURS: z.coerce.number().positive().default(72),
    /** Folder of uploaded files; the admin API writes to it, this server only reads. */
    UPLOAD_DIR: z.string().default('uploads'),
    /** Build of the public site: `client/` with the assets and `server/` with the renderer. */
    CLIENT_DIST: z.string().default('../dist'),
    /** Public base URL of the bucket when files are stored in S3. */
    S3_PUBLIC_URL: z.union([z.literal(''), z.url()]).default(''),
    VIN_API_KEY: optional,
    ...smtpFields,
  },
});

export const env = {
  ...values,
  uploadDir: path.resolve(ROOT, values.UPLOAD_DIR),
  clientDist: path.resolve(ROOT, values.CLIENT_DIST),
};
