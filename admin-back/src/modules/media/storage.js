import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { env } from '../../config/env.js';

/** Storage providers implement `save(key, buffer, mimeType) -> url` and `remove(key)`. */
const localProvider = {
  async save(key, buffer) {
    const target = path.join(env.uploadDir, key);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, buffer);
    return `/uploads/${key}`;
  },
  remove: (key) => rm(path.join(env.uploadDir, key), { force: true }),
};

async function createS3Provider() {
  const { DeleteObjectCommand, PutObjectCommand, S3Client } = await import('@aws-sdk/client-s3');
  const client = new S3Client({
    region: env.S3_REGION,
    endpoint: env.S3_ENDPOINT || undefined,
    forcePathStyle: Boolean(env.S3_ENDPOINT),
    credentials: env.S3_ACCESS_KEY_ID
      ? { accessKeyId: env.S3_ACCESS_KEY_ID, secretAccessKey: env.S3_SECRET_ACCESS_KEY }
      : undefined,
  });
  return {
    async save(key, buffer, mimeType) {
      await client.send(
        new PutObjectCommand({
          Bucket: env.S3_BUCKET,
          Key: key,
          Body: buffer,
          ContentType: mimeType,
          CacheControl: 'public, max-age=31536000, immutable',
          ContentDisposition: mimeType === 'application/pdf' ? 'attachment' : undefined,
        }),
      );
      return `${env.S3_PUBLIC_URL.replace(/\/$/, '')}/${key}`;
    },
    remove: (key) => client.send(new DeleteObjectCommand({ Bucket: env.S3_BUCKET, Key: key })),
  };
}

export const storage = env.UPLOAD_PROVIDER === 's3' ? await createS3Provider() : localProvider;
