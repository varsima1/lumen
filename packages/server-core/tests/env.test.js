import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { databaseUser, loadEnv } from '../src/config/env.js';

const root = mkdtempSync(path.join(os.tmpdir(), 'lumen-env-'));
const peerEnvFile = path.join(root, 'peer.env');
writeFileSync(peerEnvFile, 'MONGODB_URI=mongodb://shared:secret@db/lumen\n');
afterAll(() => rmSync(root, { recursive: true, force: true }));

const load = (source, options) => loadEnv({ root, fields: {}, source, ...options });
const production = {
  NODE_ENV: 'production',
  MONGODB_URI: 'mongodb://public:secret@db/lumen',
  SESSION_SECRET: 'x'.repeat(32),
};

describe('environment', () => {
  it('works without any configuration during development', () => {
    const env = load({});
    expect(env).toMatchObject({ isProduction: false, PUBLIC_SITE_URL: 'http://localhost:5173' });
    expect(env.SESSION_SECRET.length).toBeGreaterThanOrEqual(32);
  });

  it('treats blank values as missing and trims addresses', () => {
    expect(load({ MONGODB_URI: '', PUBLIC_SITE_URL: 'https://lumen.example/' })).toMatchObject({
      MONGODB_URI: 'mongodb://127.0.0.1:27017/lumen_automotive',
      PUBLIC_SITE_URL: 'https://lumen.example',
    });
  });

  it('requires a secret and database credentials in production', () => {
    expect(load(production).isProduction).toBe(true);
    expect(() => load({ ...production, SESSION_SECRET: 'short' })).toThrow(/SESSION_SECRET/);
    expect(() => load({ ...production, MONGODB_URI: 'mongodb://db/lumen' })).toThrow(/MONGODB_URI/);
  });

  it('refuses the database user of the other application', () => {
    const shared = { ...production, MONGODB_URI: 'mongodb://shared:other@db/lumen' };
    expect(() => load(shared, { peerEnvFile })).toThrow(/same database user/);
    expect(load(production, { peerEnvFile }).isProduction).toBe(true);
  });

  it('never repeats a value in the error message', () => {
    expect(() => load({ ...production, SESSION_SECRET: 'visible' })).toThrow(
      expect.not.objectContaining({ message: expect.stringContaining('visible') }),
    );
  });

  it('reads the user of a connection string', () => {
    expect(databaseUser('mongodb://a%40b:c@host/db')).toBe('a@b');
    expect(databaseUser('mongodb://host/db')).toBe('');
  });
});
