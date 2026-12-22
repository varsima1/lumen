import path from 'node:path';
import express from 'express';
import { apiNotFound } from './errorHandler.js';

export const YEAR_MS = 31_536_000_000;

/** Read-only delivery of uploaded files. Nothing inside a file can run in the site's origin. */
export const serveUploads = (directory) => [
  express.static(directory, {
    index: false,
    maxAge: YEAR_MS,
    immutable: true,
    setHeaders(res, file) {
      res.set('Content-Security-Policy', "default-src 'none'; sandbox");
      if (path.extname(file) === '.pdf') res.set('Content-Disposition', 'attachment');
    },
  }),
  apiNotFound,
];
