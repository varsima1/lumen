import { randomUUID } from 'node:crypto';
import { fileTypeFromBuffer } from 'file-type';
import sharp from 'sharp';
import { AppError } from '@lumen/server-core/common/errors';
import { Media } from '@lumen/server-core/modules/media/media.model';
import { storage } from './storage.js';

const IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif']);
const WIDTHS = [320, 640, 1024];
const MAX_WIDTH = 1920;
const MAX_PIXELS = 50_000_000;
const ACTIVE_PDF = /\/(JavaScript|JS|Launch|EmbeddedFile|OpenAction\s*<<[^>]*\/JS)\b/;

const newKey = () => `${new Date().toISOString().slice(0, 7)}/${randomUUID()}`;

/** Re-encoding to WebP drops metadata and anything hidden inside the original file. */
async function storeImage(buffer) {
  const image = sharp(buffer, { limitInputPixels: MAX_PIXELS, animated: false }).rotate();
  const encode = (width) =>
    image
      .clone()
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer({ resolveWithObject: true });
  const base = newKey();
  const main = await encode(MAX_WIDTH);
  const url = await storage.save(`${base}.webp`, main.data, 'image/webp');
  const variants = [];
  for (const width of WIDTHS.filter((candidate) => candidate < main.info.width)) {
    const { data } = await encode(width);
    const key = `${base}-${width}.webp`;
    variants.push({ width, key, url: await storage.save(key, data, 'image/webp') });
  }
  return {
    kind: 'image',
    key: `${base}.webp`,
    url,
    mimeType: 'image/webp',
    size: main.info.size,
    width: main.info.width,
    height: main.info.height,
    variants,
  };
}

async function storePdf(buffer) {
  if (ACTIVE_PDF.test(buffer.toString('latin1'))) throw new AppError(422, 'unsafe_document');
  const key = `${newKey()}.pdf`;
  return {
    kind: 'document',
    key,
    url: await storage.save(key, buffer, 'application/pdf'),
    mimeType: 'application/pdf',
    size: buffer.length,
    variants: [],
  };
}

/** The type is decided from the file content; the client-supplied name and type are not trusted. */
async function store(buffer) {
  const type = await fileTypeFromBuffer(buffer);
  if (type?.mime === 'application/pdf') return storePdf(buffer);
  if (!IMAGE_TYPES.has(type?.mime)) throw new AppError(415, 'unsupported_file_type');
  try {
    return await storeImage(buffer);
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(422, 'invalid_image');
  }
}

const cleanName = (name) =>
  Buffer.from(name ?? 'file', 'latin1')
    .toString('utf8')
    .replace(/[^\p{L}\p{N}._ -]/gu, '')
    .slice(0, 200) || 'file';

export async function createMedia({ buffer, originalname }, extra = {}) {
  return Media.create({ filename: cleanName(originalname), ...(await store(buffer)), ...extra });
}

export async function removeFiles({ key, variants = [] }) {
  await Promise.all([key, ...variants.map((variant) => variant.key)].map((item) => storage.remove(item)));
}

/** Swaps the file while every record that references the media entry stays valid. */
export async function replaceMedia(doc, { buffer, originalname }) {
  const previous = { key: doc.key, variants: doc.toObject().variants };
  const stored = await store(buffer);
  if (stored.kind !== doc.kind) {
    await removeFiles(stored);
    throw new AppError(422, 'media_kind_mismatch');
  }
  doc.set({ width: null, height: null, ...stored, filename: cleanName(originalname) });
  await doc.save();
  await removeFiles(previous);
  return doc;
}
