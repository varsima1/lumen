import { describe, expect, it } from 'vitest';
import { deploymentConfig } from '../scripts/vercel-config.mjs';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

it('includes every internal dependency in the repository and links it locally in npm ci', () => {
  const root = JSON.parse(readFileSync('package.json', 'utf8'));
  const lock = JSON.parse(readFileSync('package-lock.json', 'utf8'));
  const folders = root.workspaces.flatMap((folder) => folder.endsWith('/*')
    ? readdirSync(folder.slice(0, -2), { withFileTypes: true })
      .filter((entry) => entry.isDirectory()).map((entry) => `${folder.slice(0, -1)}${entry.name}`)
    : [folder]);
  const manifests = folders.map((folder) => ({ folder,
    ...JSON.parse(readFileSync(path.join(folder, 'package.json'), 'utf8')) }));
  const byName = new Map(manifests.map((manifest) => [manifest.name, manifest]));
  for (const manifest of [root, ...manifests]) {
    for (const name of Object.keys(manifest.dependencies ?? {}).filter((name) => name.startsWith('@lumen/'))) {
      expect(byName.has(name), `${manifest.name} requires missing workspace ${name}`).toBe(true);
      expect(lock.packages[`node_modules/${name}`]).toMatchObject({
        link: true, resolved: byName.get(name).folder,
      });
    }
  }
});

describe('Vercel routing', () => {
  it.each(['public', 'admin'])('forwards every %s path and HTTP method to Express', (app) => {
    expect(deploymentConfig({ LUMEN_APP: app, LUMEN_BACKEND_ORIGIN: 'https://backend.example.com' }))
      .toEqual({ version: 3, routes: [{ src: '/(.*)', dest: 'https://backend.example.com/$1' }] });
  });
  it.each([undefined, 'http://backend.example.com', 'https://user:password@example.com',
    'https://example.com/api', 'https://example.com?token=secret', 'https://localhost'])
    ('rejects an invalid backend origin', (origin) => {
      expect(() => deploymentConfig({ LUMEN_BACKEND_ORIGIN: origin })).toThrow();
    });
  it('rejects a self-referencing proxy', () => {
    expect(() => deploymentConfig({ LUMEN_BACKEND_ORIGIN: 'https://site.vercel.app',
      VERCEL_URL: 'site.vercel.app' })).toThrow();
  });
});
