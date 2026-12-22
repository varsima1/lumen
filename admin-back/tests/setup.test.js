/** Production configuration and the command that creates the first administrator. */
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { describe, expect, it } from 'vitest';
import { collection, newPassword, signedIn, unique, useDatabase } from './helpers.js';

useDatabase();
const run = promisify(execFile);
const file = (path) => fileURLToPath(new URL(path, import.meta.url));

describe('production configuration', () => {
  const production = {
    NODE_ENV: 'production',
    MONGODB_URI: 'mongodb://lumen_admin:x@127.0.0.1:27017/lumen_automotive_test',
    SESSION_SECRET: 's'.repeat(40),
    MFA_ENCRYPTION_KEY: 'k'.repeat(40),
    REQUIRE_ADMIN_MFA: '',
  };
  const script = `import(${JSON.stringify(new URL('../src/config/env.js', import.meta.url).href)})
    .then(({ env }) => console.log(env.REQUIRE_ADMIN_MFA), (error) => console.log(error.message))`;
  const load = async (changes = {}) =>
    (await run(process.execPath, ['-e', script], { env: { ...process.env, ...production, ...changes } }))
      .stdout;

  it('demands two-factor authentication unless it is left to the panel', async () => {
    expect(await load()).toBe('true\n');
    expect(await load({ REQUIRE_ADMIN_MFA: 'false' })).toBe('false\n');
    expect(await load({ NODE_ENV: 'development' })).toBe('false\n');
  });

  it('needs an encryption key of its own', async () => {
    for (const key of ['', 'short', production.SESSION_SECRET, 'lumen-development-only-mfa-encryption-key'])
      expect(await load({ MFA_ENCRYPTION_KEY: key }), key).toContain('MFA_ENCRYPTION_KEY');
  });
});

describe('admin:create', () => {
  const create = (values) =>
    run(process.execPath, [file('../src/seeds/createAdmin.js')], {
      env: { ...process.env, ADMIN_EMAIL: '', ADMIN_NAME: '', ADMIN_PASSWORD: '', ...values },
    });

  it('creates a super administrator and announces two-factor authentication', async () => {
    const email = `${unique()}@staff.test`;
    const password = newPassword();
    const values = { ADMIN_EMAIL: email, ADMIN_NAME: 'Owner', ADMIN_PASSWORD: password };
    const { stdout, stderr } = await create({ ...values, REQUIRE_ADMIN_MFA: 'true' });
    expect(stdout).toContain('Two-factor authentication is required');
    expect(stdout + stderr).not.toContain(password);
    expect((await signedIn({ email, password })).session.user.role.key).toBe('super_admin');
    expect(await collection('auditlogs').findOne({ label: email })).toMatchObject({
      action: 'super_admin_created',
    });
    await expect(create(values)).rejects.toMatchObject({ code: 1 });
  });

  it('has no default password and refuses weak or incomplete values', async () => {
    const values = { ADMIN_EMAIL: `${unique()}@staff.test`, ADMIN_NAME: 'Owner' };
    await expect(create(values)).rejects.toMatchObject({ stderr: expect.stringContaining('ADMIN_PASSWORD') });
    await expect(create({ ...values, ADMIN_PASSWORD: 'short' })).rejects.toMatchObject({ code: 1 });
    await expect(
      create({ ...values, ADMIN_EMAIL: 'nobody', ADMIN_PASSWORD: newPassword() }),
    ).rejects.toMatchObject({ stderr: expect.stringContaining('e-mail') });
    expect(await collection('admins').countDocuments({ email: values.ADMIN_EMAIL })).toBe(0);
  });
});
