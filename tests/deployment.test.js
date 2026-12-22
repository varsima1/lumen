import { describe, expect, it } from 'vitest';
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

describe('static Vercel deployment', () => {
  const config=JSON.parse(readFileSync('vercel.json','utf8'));
  it('publishes only the client build', () => {
    expect(config.framework).toBe('vite');
    expect(config.outputDirectory).toBe('dist/client');
    expect(config.buildCommand).toBe('npm run build');
    expect(config.functions).toBeUndefined();
  });
  it('supports direct visits to React routes', () => {
    expect(config.rewrites[0].destination).toBe('/index.html');
    expect(new RegExp('^'+config.rewrites[0].source+'$').test('/ka/products')).toBe(true);
    expect(new RegExp('^'+config.rewrites[0].source+'$').test('/preview-media/image.webp')).toBe(false);
  });
});
