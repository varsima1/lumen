import './role.js';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEnv, optional, smtpFields } from '@lumen/server-core/config/env';
import { z } from 'zod';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
/** Keeps authenticator secrets readable across restarts of a development server. */
const DEVELOPMENT_MFA_KEY = 'lumen-development-only-mfa-encryption-key';

const values = loadEnv({
  root: ROOT,
  peerEnvFile: path.join(ROOT, '../server/.env'),
  fields: {
    PORT: z.coerce.number().int().positive().default(5001),
    ADMIN_URL: z.url().default('http://localhost:5174'),
    ADMIN_DIST: z.string().default('../admin-front/dist'),
    /** Defaults to true in production. */
    REQUIRE_ADMIN_MFA: z.enum(['true', 'false']).optional(),
    MFA_ENCRYPTION_KEY: optional,
    UPLOAD_PROVIDER: z.enum(['local', 's3']).default('local'),
    UPLOAD_DIR: z.string().default('../server/uploads'),
    MAX_UPLOAD_SIZE_MB: z.coerce.number().positive().max(100).default(10),
    S3_BUCKET: optional,
    S3_REGION: optional,
    S3_ENDPOINT: optional,
    S3_ACCESS_KEY_ID: optional,
    S3_SECRET_ACCESS_KEY: optional,
    S3_PUBLIC_URL: optional,
    ...smtpFields,
  },
  rules(env, issue) {
    if (env.NODE_ENV === 'production') {
      const key = env.MFA_ENCRYPTION_KEY;
      if (key.length < 32) issue('MFA_ENCRYPTION_KEY', 'must be at least 32 characters');
      else if ([DEVELOPMENT_MFA_KEY, env.SESSION_SECRET].includes(key))
        issue('MFA_ENCRYPTION_KEY', 'must be a secret of its own');
    }
    if (env.UPLOAD_PROVIDER !== 's3') return;
    for (const key of ['S3_BUCKET', 'S3_REGION', 'S3_PUBLIC_URL'])
      if (!env[key]) issue(key, 'required for UPLOAD_PROVIDER=s3');
  },
});

export const env = {
  ...values,
  REQUIRE_ADMIN_MFA: values.REQUIRE_ADMIN_MFA ? values.REQUIRE_ADMIN_MFA === 'true' : values.isProduction,
  MFA_ENCRYPTION_KEY: values.MFA_ENCRYPTION_KEY || DEVELOPMENT_MFA_KEY,
  uploadDir: path.resolve(ROOT, values.UPLOAD_DIR),
  adminDist: path.resolve(ROOT, values.ADMIN_DIST),
};
