/** Environment schema and loader shared by both APIs. Each app adds its own variables. */
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import { z } from 'zod';

export const optional = z.string().trim().optional().default('');
export const flag = z
  .enum(['true', 'false'])
  .default('false')
  .transform((value) => value === 'true');
const MIN_SECRET_LENGTH = 32;

export const smtpFields = {
  SMTP_HOST: optional,
  SMTP_PORT: z.coerce.number().int().default(587),
  SMTP_USER: optional,
  SMTP_PASS: optional,
  SMTP_FROM: optional,
};

const baseFields = {
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  MONGODB_URI: z
    .string()
    .regex(/^mongodb(\+srv)?:\/\//, 'must start with mongodb:// or mongodb+srv://')
    .default('mongodb://127.0.0.1:27017/lumen_automotive'),
  PUBLIC_SITE_URL: z.url().default('http://localhost:5173'),
  TRUST_PROXY: z.coerce.number().int().min(0).default(0),
  SESSION_SECRET: optional,
};

/** User name inside a MongoDB connection string; empty when there is none or it cannot be read. */
export function databaseUser(uri) {
  const [, credentials] = /^mongodb(?:\+srv)?:\/\/([^/@]+)@/.exec(uri ?? '') ?? [];
  try {
    return decodeURIComponent(credentials?.split(':')[0] ?? '');
  } catch {
    return '';
  }
}

/** Database user configured for the other application, when its .env file is on this machine. */
function peerDatabaseUser(file) {
  return file && existsSync(file) ? databaseUser(dotenv.parse(readFileSync(file)).MONGODB_URI) : '';
}

function productionRules(env, ctx, peerEnvFile) {
  const issue = (key, message) => ctx.addIssue({ code: 'custom', path: [key], message });
  if (env.SESSION_SECRET.length < MIN_SECRET_LENGTH)
    issue('SESSION_SECRET', `must be at least ${MIN_SECRET_LENGTH} characters`);
  const user = databaseUser(env.MONGODB_URI);
  if (!user) issue('MONGODB_URI', 'must contain the credentials of a database user in production');
  else if (user === peerDatabaseUser(peerEnvFile))
    issue('MONGODB_URI', 'must not use the same database user as the other application');
}

const withoutSlash = (url) => url.replace(/\/+$/, '');

/**
 * Reads `<root>/.env` and the process environment and validates them.
 * @param {string} options.root          Folder of the application; relative paths start there
 * @param {object} options.fields        Additional zod fields
 * @param {Function} [options.rules]     `(env, issue) => void` for rules across fields
 * @param {string} [options.peerEnvFile] The .env file of the other application
 */
export function loadEnv({ root, fields, rules, peerEnvFile, source = process.env }) {
  if (source === process.env) dotenv.config({ path: path.join(root, '.env'), quiet: true });
  const schema = z.object({ ...baseFields, ...fields }).superRefine((env, ctx) => {
    if (env.NODE_ENV === 'production') productionRules(env, ctx, peerEnvFile);
    rules?.(env, (key, message) => ctx.addIssue({ code: 'custom', path: [key], message }));
  });
  // Blank values in .env mean "use the default".
  const parsed = schema.safeParse(
    Object.fromEntries(Object.entries(source).filter(([, value]) => value !== '')),
  );
  if (!parsed.success) {
    const lines = parsed.error.issues.map((issue) => `  ${issue.path.join('.')}: ${issue.message}`);
    throw new Error(`Invalid environment configuration:\n${lines.join('\n')}`);
  }
  const env = parsed.data;
  return {
    ...env,
    // Without a configured secret, development sessions end when the server restarts.
    SESSION_SECRET: env.SESSION_SECRET || randomBytes(48).toString('hex'),
    PUBLIC_SITE_URL: withoutSlash(env.PUBLIC_SITE_URL),
    ...(env.ADMIN_URL && { ADMIN_URL: withoutSlash(env.ADMIN_URL) }),
    isProduction: env.NODE_ENV === 'production',
    isTest: env.NODE_ENV === 'test',
  };
}
