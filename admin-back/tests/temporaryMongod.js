/** A MongoDB server with access control in a temporary folder, for the test of the database roles. */
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { existsSync, readdirSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { MongoClient } from 'mongodb';
import { freePort } from './publicServer.js';

const INSTALLATIONS = 'C:/Program Files/MongoDB/Server';

export function findMongod() {
  if (process.env.MONGOD_PATH) return process.env.MONGOD_PATH;
  if (!existsSync(INSTALLATIONS)) return null;
  const versions = readdirSync(INSTALLATIONS).sort((a, b) => parseFloat(b) - parseFloat(a));
  return (
    versions.map((version) => path.join(INSTALLATIONS, version, 'bin/mongod.exe')).find(existsSync) ?? null
  );
}

export async function startMongod(executable, root) {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'lumen-mongod-'));
  const port = await freePort();
  const child = spawn(
    executable,
    ['--auth', '--port', String(port), '--bind_ip', '127.0.0.1', '--dbpath', directory],
    { stdio: 'ignore' },
  );
  const stop = async () => {
    if (child.exitCode === null && child.signalCode === null) {
      child.kill();
      await once(child, 'exit');
    }
    await rm(directory, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  };
  try {
    // MongoDB lets the first user be created from this computer without signing in.
    const client = await new MongoClient(`mongodb://127.0.0.1:${port}`, {
      serverSelectionTimeoutMS: 20_000,
    }).connect();
    await client.db('admin').command({ createUser: root.name, pwd: root.password, roles: ['root'] });
    await client.close();
  } catch (error) {
    await stop();
    throw error;
  }
  return { host: `127.0.0.1:${port}`, stop };
}
