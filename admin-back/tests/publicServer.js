/** The public server as a process of its own, as in production, on a free port. */
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:net';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, expect } from 'vitest';

const directory = fileURLToPath(new URL('../../server/', import.meta.url));

export async function freePort() {
  const probe = createServer().listen(0, '127.0.0.1');
  await once(probe, 'listening');
  const { port } = probe.address();
  probe.close();
  await once(probe, 'close');
  return port;
}

export async function startPublicServer(env = {}) {
  const port = await freePort();
  const child = spawn(process.execPath, ['src/server.js'], {
    cwd: directory,
    env: { ...process.env, PORT: String(port), CLIENT_DIST: 'not-built', ...env },
    stdio: ['ignore', 'ignore', 'pipe'],
  });
  let errors = '';
  child.stderr.on('data', (chunk) => (errors += chunk));
  const origin = `http://127.0.0.1:${port}/api/v1`;
  const stop = async () => {
    if (child.exitCode !== null || child.signalCode !== null) return;
    child.kill();
    await once(child, 'exit');
  };
  const isReady = () =>
    fetch(`${origin}/health`).then(
      ({ ok }) => ok,
      () => false,
    );
  const deadline = Date.now() + 15_000;
  while (!(await isReady())) {
    if (child.exitCode === null && Date.now() < deadline) await sleep(100);
    else {
      await stop();
      throw new Error(`The public server did not start: ${errors}`);
    }
  }

  const call = async (path, { body, ...options } = {}) => {
    const response = await fetch(`${origin}${path}`, {
      ...options,
      ...(body && { body: JSON.stringify(body), headers: { 'content-type': 'application/json' } }),
    });
    const content = response.status === 204 ? {} : await response.json();
    return { status: response.status, body: content, data: content.data };
  };
  return {
    origin,
    stop,
    get: (path) => call(path),
    post: (path, body) => call(path, { method: 'POST', body }),
  };
}

/** Runs the public server for one test file. Changes arrive there within about a second. */
export function usePublicServer() {
  let server;
  beforeAll(async () => {
    server = await startPublicServer();
  });
  afterAll(() => server?.stop());
  const eventually = (path, pick) =>
    expect.poll(async () => pick(await server.get(path)), { timeout: 4000, interval: 150 });
  return {
    get: (path) => server.get(path),
    post: (path, body) => server.post(path, body),
    /** `await site.eventually(path, pick).toBe(value)` */
    eventually,
    becomes: (path, status) => eventually(path, (response) => response.status).toBe(status),
  };
}
