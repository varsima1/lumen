/** Delivers the built administration panel when it is present. */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import express from 'express';
import { apiNotFound } from '@lumen/server-core/middleware/errorHandler';
import { YEAR_MS } from '@lumen/server-core/middleware/uploads';

export function mountAdminShell(app, directory) {
  const file = path.join(directory, 'index.html');
  if (!existsSync(file)) return;
  const template = readFileSync(file, 'utf8');
  app.use(
    '/assets',
    express.static(path.join(directory, 'assets'), { maxAge: YEAR_MS, immutable: true }),
    apiNotFound,
  );
  app.use(express.static(directory, { index: false }));
  app.get('/{*path}', (_req, res) =>
    res
      .type('html')
      .set('Cache-Control', 'no-cache')
      .send(template.replace(/<script(?=[ >])/g, `<script nonce="${res.locals.nonce}"`)),
  );
}
