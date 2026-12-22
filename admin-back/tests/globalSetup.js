import { execFile } from 'node:child_process';
import { rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const script = fileURLToPath(new URL('./prepareDatabase.js', import.meta.url));

/** Prepares the database of the suite in a process of its own and removes the uploads at the end. */
export default async function setup({ config }) {
  await promisify(execFile)(process.execPath, [script], { env: { ...process.env, ...config.env } });
  return () => rm(config.env.UPLOAD_DIR, { recursive: true, force: true });
}
