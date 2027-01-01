import { del, put } from '@vercel/blob';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.join(__dirname, 'data');

export const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');

export function isBlobConfigured() {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN && process.env.BLOB_READ_WRITE_TOKEN.trim());
}

/**
 * Persists a magic-byte-verified image buffer to Vercel Blob (production)
 * or local disk (development).
 */
export async function savePhoto({ key, buffer, mimeType }) {
  if (isBlobConfigured()) {
    const blob = await put(`memories/${key}`, buffer, {
      access: 'public',
      contentType: mimeType,
      addRandomSuffix: false,
      cacheControlMaxAge: 31536000,
    });
    return {
      key,
      url: blob.url,
      mimeType,
    };
  }

  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  const destPath = path.join(UPLOADS_DIR, key);
  fs.writeFileSync(destPath, buffer, { flag: 'wx' });
  return {
    key,
    url: `/uploads/${key}`,
    mimeType,
  };
}

/**
 * Deletes previously saved photos from Vercel Blob or local disk.
 * Never throws so database cleanup can proceed reliably.
 */
export async function removePhotos(photos) {
  if (!Array.isArray(photos) || photos.length === 0) return;

  for (const photo of photos) {
    try {
      if (photo?.url && /^https?:\/\//i.test(photo.url) && isBlobConfigured()) {
        await del(photo.url);
      } else if (photo?.key && !process.env.VERCEL) {
        const target = path.join(UPLOADS_DIR, photo.key);
        if (fs.existsSync(target)) {
          fs.unlinkSync(target);
        }
      }
    } catch {
      // Ignore individual cleanup errors
    }
  }
}
