/** Settings of the two test suites. Each uses a database and an upload folder of its own. */
import os from 'node:os';
import path from 'node:path';

const server = process.env.TEST_MONGODB_SERVER || 'mongodb://127.0.0.1:27017';
/** `TEST_RUN=second` (letters only) lets two people run the same suite at once. */
const run = process.env.TEST_RUN ? `_${process.env.TEST_RUN}` : '';

export const testEnvironment = (name, suite = name + run) => ({
  NODE_ENV: 'test',
  MONGODB_URI: `${server}/lumen_automotive_test_${suite}`,
  UPLOAD_PROVIDER: 'local',
  UPLOAD_DIR: path.join(os.tmpdir(), `lumen-test-uploads-${suite}`),
  PUBLIC_SITE_URL: 'http://localhost:5173',
  ADMIN_URL: 'http://localhost:5174',
  REQUIRE_ADMIN_MFA: 'false',
  SMTP_HOST: '',
});
