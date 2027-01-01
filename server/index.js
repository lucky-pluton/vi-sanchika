import 'dotenv/config';
import express from 'express';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import multer from 'multer';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { UPLOADS_DIR, isBlobConfigured, removePhotos, savePhoto } from './storage.js';
import { DatabaseNotConfiguredError, getActiveDbMode, getStore } from './store.js';
import {
  LIMITS,
  detectImageType,
  isSafePhotoFilename,
  isValidUuid,
  validateEntryPayload,
  validateLetterPayload,
} from './validation.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DIST_DIR = path.resolve(__dirname, '..', 'dist');

const PORT = Number(process.env.PORT || 3001);
const ADMIN_TOKEN = (process.env.ADMIN_TOKEN || '').trim();
const isAdminConfigured =
  ADMIN_TOKEN.length >= 12 && ADMIN_TOKEN !== 'change-this-to-a-long-random-secret';

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

// Security headers with Google Fonts & Vercel Blob CDN images allowed
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'same-origin' },
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        imgSrc: [
          "'self'",
          'data:',
          'blob:',
          'https://*.public.blob.vercel-storage.com',
        ],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
        scriptSrc: ["'self'"],
        connectSrc: ["'self'"],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        frameAncestors: ["'none'"],
      },
    },
  })
);

app.use(express.json({ limit: '64kb' }));

// CORS allowlist (same-origin by default)
const allowedOrigins = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

if (allowedOrigins.length > 0) {
  app.use('/api', (req, res, next) => {
    const origin = req.headers.origin;
    if (origin && allowedOrigins.includes(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      if (req.method === 'OPTIONS') {
        return res.sendStatus(204);
      }
    }
    return next();
  });
}

// Rate limiters
const createEntryLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    error: 'You have added several memories in a short time. Please wait a little while before adding another page.',
  },
});

const createLetterLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    error: 'You have sent several letters in a short time. Please pause for a little while before writing another.',
  },
});

const adminLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Too many curator requests. Please wait a few minutes and try again.' },
});

// Multer holds files in memory so we can inspect magic bytes before saving
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: LIMITS.MAX_PHOTO_BYTES,
    files: LIMITS.MAX_PHOTOS,
    fieldSize: 16 * 1024,
    fields: 10,
  },
  fileFilter(_req, file, cb) {
    const allowedMimes = new Set(['image/jpeg', 'image/png', 'image/webp']);
    if (!allowedMimes.has(file.mimetype)) {
      return cb(new Error('Only JPG, PNG, and WEBP photographs are supported.'));
    }
    return cb(null, true);
  },
});

function timingSafeCompare(a, b) {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function requireAdmin(req, res, next) {
  if (!isAdminConfigured) {
    return res.status(503).json({
      error: 'Curator moderation is not enabled yet. Set a strong ADMIN_TOKEN in your environment variables to manage entries.',
    });
  }

  const authHeader = req.headers.authorization || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    return res.status(401).json({ error: 'Curator passcode is required.' });
  }

  const provided = match[1].trim();
  if (!timingSafeCompare(provided, ADMIN_TOKEN)) {
    return res.status(403).json({ error: 'That curator token did not match.' });
  }

  return next();
}

function handleApiError(res, err, fallbackMessage) {
  if (err instanceof DatabaseNotConfiguredError || err?.status === 503) {
    return res.status(503).json({ error: err.message });
  }
  console.error(fallbackMessage, err);
  return res.status(500).json({ error: fallbackMessage });
}

// Serve local uploaded photos safely when running outside Vercel Blob
app.get('/uploads/:filename', (req, res) => {
  const { filename } = req.params;
  if (!isSafePhotoFilename(filename)) {
    return res.status(404).end();
  }
  const fullPath = path.resolve(UPLOADS_DIR, filename);
  if (!fullPath.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(fullPath)) {
    return res.status(404).end();
  }
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  return res.sendFile(fullPath);
});

// Health & storage diagnostics
app.get('/api/health', async (_req, res) => {
  const dbMode = getActiveDbMode();
  const blobConfigured = isBlobConfigured();

  if (dbMode === 'unconfigured') {
    return res.status(503).json({
      ok: false,
      service: 'vi-sanchika',
      dbMode,
      blobConfigured,
      curatorEnabled: isAdminConfigured,
      error: 'Database is not connected yet. Attach Supabase or Neon Postgres in Vercel Storage.',
    });
  }

  try {
    const store = await getStore();
    const [entryCount, letterCount] = await Promise.all([
      store.countPublicEntries(),
      store.countApprovedLetters(),
    ]);
    return res.json({
      ok: true,
      service: 'vi-sanchika',
      dbMode,
      blobConfigured,
      entryCount,
      letterCount,
      curatorEnabled: isAdminConfigured,
    });
  } catch (err) {
    return handleApiError(res, err, 'Health check failed while querying the database.');
  }
});

// ---------------------------------------------------------------------------
// Memory Entries API
// ---------------------------------------------------------------------------

app.get('/api/entries', async (req, res) => {
  try {
    const store = await getStore();
    const query = typeof req.query.q === 'string' ? req.query.q.slice(0, 80) : '';
    const [entries, total] = await Promise.all([
      store.listPublicEntries(query),
      store.countPublicEntries(),
    ]);
    return res.json({ entries, total });
  } catch (err) {
    return handleApiError(res, err, 'Unable to open the memory book right now. Please try again.');
  }
});

app.get('/api/entries/:id', async (req, res) => {
  const { id } = req.params;
  if (!isValidUuid(id)) {
    return res.status(404).json({ error: 'Memory page not found.' });
  }
  try {
    const store = await getStore();
    const entry = await store.getPublicEntryById(id);
    if (!entry) {
      return res.status(404).json({ error: 'Memory page not found.' });
    }
    return res.json({ entry });
  } catch (err) {
    return handleApiError(res, err, 'Unable to load this memory page.');
  }
});

app.post('/api/entries', createEntryLimiter, (req, res) => {
  upload.array('photos', LIMITS.MAX_PHOTOS)(req, res, async (uploadErr) => {
    if (uploadErr) {
      if (uploadErr instanceof multer.MulterError) {
        if (uploadErr.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({ error: 'Each photograph must be smaller than 5 MB.' });
        }
        if (uploadErr.code === 'LIMIT_FILE_COUNT' || uploadErr.code === 'LIMIT_UNEXPECTED_FILE') {
          return res.status(400).json({ error: `You can add up to ${LIMITS.MAX_PHOTOS} photographs per memory.` });
        }
        return res.status(400).json({ error: 'We could not process those photographs. Please try again.' });
      }
      return res.status(400).json({ error: uploadErr.message || 'Invalid file upload.' });
    }

    // Silent honeypot protection against automated spam
    if (typeof req.body?.website === 'string' && req.body.website.trim().length > 0) {
      return res.status(201).json({
        entry: {
          id: crypto.randomUUID(),
          name: 'Community Member',
          memory2026: '',
          resolution2027: '',
          photos: [],
          createdAt: new Date().toISOString(),
        },
        duplicate: false,
      });
    }

    const validation = validateEntryPayload(req.body);
    if (!validation.isValid) {
      return res.status(400).json({
        error: 'Please check the highlighted fields before preserving your memory.',
        fieldErrors: validation.errors,
      });
    }

    const { name, memory2026, resolution2027, submissionToken } = validation.data;
    const savedPhotos = [];

    try {
      const store = await getStore();

      // Idempotency check to prevent accidental duplicate submissions
      if (submissionToken) {
        const existing = await store.getEntryBySubmissionToken(submissionToken);
        if (existing) {
          return res.status(200).json({ entry: existing, duplicate: true });
        }
      }

      const files = Array.isArray(req.files) ? req.files : [];
      for (const file of files) {
        const detected = detectImageType(file.buffer);
        if (!detected) {
          await removePhotos(savedPhotos);
          return res.status(400).json({
            error: 'One of the uploaded files is not a valid JPG, PNG, or WEBP image.',
          });
        }
        const key = `${crypto.randomUUID()}${detected.ext}`;
        const stored = await savePhoto({
          key,
          buffer: file.buffer,
          mimeType: detected.mimeType,
        });
        savedPhotos.push(stored);
      }

      const entry = await store.insertEntry({
        id: crypto.randomUUID(),
        name,
        memory2026,
        resolution2027,
        photos: savedPhotos,
        submissionToken,
        createdAt: new Date().toISOString(),
      });

      return res.status(201).json({ entry, duplicate: false });
    } catch (err) {
      await removePhotos(savedPhotos);
      if (
        (String(err?.message || '').includes('UNIQUE constraint failed') || err?.code === '23505') &&
        submissionToken
      ) {
        try {
          const store = await getStore();
          const existing = await store.getEntryBySubmissionToken(submissionToken);
          if (existing) {
            return res.status(200).json({ entry: existing, duplicate: true });
          }
        } catch {
          // fall through to error handler
        }
      }
      return handleApiError(res, err, 'We could not save your memory page right now. Please try again.');
    }
  });
});

app.get('/api/admin/entries', adminLimiter, requireAdmin, async (_req, res) => {
  try {
    const store = await getStore();
    const entries = await store.listAllEntriesForAdmin();
    return res.json({ entries });
  } catch (err) {
    return handleApiError(res, err, 'Unable to load entries for moderation.');
  }
});

app.patch('/api/admin/entries/:id/visibility', adminLimiter, requireAdmin, async (req, res) => {
  const { id } = req.params;
  if (!isValidUuid(id)) {
    return res.status(404).json({ error: 'Entry not found.' });
  }
  try {
    const store = await getStore();
    const updated = await store.setEntryVisibility(id, Boolean(req.body?.isHidden));
    if (!updated) {
      return res.status(404).json({ error: 'Entry not found.' });
    }
    return res.json({ entry: updated });
  } catch (err) {
    return handleApiError(res, err, 'Could not update entry visibility.');
  }
});

app.delete('/api/admin/entries/:id', adminLimiter, requireAdmin, async (req, res) => {
  const { id } = req.params;
  if (!isValidUuid(id)) {
    return res.status(404).json({ error: 'Entry not found.' });
  }
  try {
    const store = await getStore();
    const deleted = await store.deleteEntryById(id);
    if (!deleted) {
      return res.status(404).json({ error: 'Entry not found.' });
    }
    await removePhotos(deleted.photos);
    return res.json({ ok: true, id: deleted.id });
  } catch (err) {
    return handleApiError(res, err, 'Could not delete entry.');
  }
});

// ---------------------------------------------------------------------------
// Anonymous Letters API (अनकहे ख़त)
// Intentionally collects and returns zero sender-identifying metadata.
// ---------------------------------------------------------------------------

app.get('/api/letters', async (req, res) => {
  try {
    const store = await getStore();
    const recipient = typeof req.query.recipient === 'string' ? req.query.recipient.slice(0, 80) : '';
    const [letters, total] = await Promise.all([
      store.listApprovedLetters(recipient),
      store.countApprovedLetters(),
    ]);
    const trimmedQuery = recipient.trim();
    return res.json({
      letters,
      total,
      recipientQuery: trimmedQuery,
      matchCount: trimmedQuery ? letters.length : total,
    });
  } catch (err) {
    return handleApiError(res, err, 'Unable to open the letter box right now. Please try again.');
  }
});

app.get('/api/letters/:id', async (req, res) => {
  const { id } = req.params;
  if (!isValidUuid(id)) {
    return res.status(404).json({ error: 'Letter not found.' });
  }
  try {
    const store = await getStore();
    const letter = await store.getApprovedLetterById(id);
    if (!letter) {
      return res.status(404).json({ error: 'Letter not found.' });
    }
    return res.json({ letter });
  } catch (err) {
    return handleApiError(res, err, 'Unable to open this letter right now.');
  }
});

app.post('/api/letters', createLetterLimiter, async (req, res) => {
  if (typeof req.body?.website === 'string' && req.body.website.trim().length > 0) {
    return res.status(201).json({
      receipt: {
        id: crypto.randomUUID(),
        recipientType: 'person',
        recipientName: 'Someone special',
        createdAt: new Date().toISOString(),
      },
      duplicate: false,
    });
  }

  const validation = validateLetterPayload(req.body);
  if (!validation.isValid) {
    return res.status(400).json({
      error: 'Please check the highlighted fields before sending your letter.',
      fieldErrors: validation.errors,
    });
  }

  const { recipientType, recipientName, recipientNormalized, content, submissionToken } =
    validation.data;

  try {
    const store = await getStore();

    if (submissionToken) {
      const existing = await store.getLetterReceiptBySubmissionToken(submissionToken);
      if (existing) {
        return res.status(200).json({ receipt: existing, duplicate: true });
      }
    }

    const receipt = await store.insertUnsaidLetter({
      id: crypto.randomUUID(),
      recipientType,
      recipientName,
      recipientNormalized,
      content,
      submissionToken,
      createdAt: new Date().toISOString(),
    });
    return res.status(201).json({ receipt, duplicate: false });
  } catch (err) {
    if (
      (String(err?.message || '').includes('UNIQUE constraint failed') || err?.code === '23505') &&
      submissionToken
    ) {
      try {
        const store = await getStore();
        const existing = await store.getLetterReceiptBySubmissionToken(submissionToken);
        if (existing) {
          return res.status(200).json({ receipt: existing, duplicate: true });
        }
      } catch {
        // fall through
      }
    }
    return handleApiError(res, err, 'We could not save your letter right now. Please try again.');
  }
});

app.get('/api/admin/letters', adminLimiter, requireAdmin, async (req, res) => {
  try {
    const store = await getStore();
    const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
    const [letters, counts] = await Promise.all([
      store.listLettersForAdmin(status),
      store.getAdminLetterCounts(),
    ]);
    return res.json({ letters, counts });
  } catch (err) {
    return handleApiError(res, err, 'Unable to load letters for moderation.');
  }
});

app.patch('/api/admin/letters/:id/status', adminLimiter, requireAdmin, async (req, res) => {
  const { id } = req.params;
  if (!isValidUuid(id)) {
    return res.status(404).json({ error: 'Letter not found.' });
  }
  const status = typeof req.body?.status === 'string' ? req.body.status.trim() : '';
  if (status !== 'pending' && status !== 'approved' && status !== 'hidden') {
    return res.status(400).json({ error: 'Status must be pending, approved, or hidden.' });
  }
  try {
    const store = await getStore();
    const updated = await store.updateLetterModerationStatus(id, status);
    if (!updated) {
      return res.status(404).json({ error: 'Letter not found.' });
    }
    const counts = await store.getAdminLetterCounts();
    return res.json({ letter: updated, counts });
  } catch (err) {
    return handleApiError(res, err, 'Could not update letter status.');
  }
});

app.delete('/api/admin/letters/:id', adminLimiter, requireAdmin, async (req, res) => {
  const { id } = req.params;
  if (!isValidUuid(id)) {
    return res.status(404).json({ error: 'Letter not found.' });
  }
  try {
    const store = await getStore();
    const deleted = await store.deleteLetterById(id);
    if (!deleted) {
      return res.status(404).json({ error: 'Letter not found.' });
    }
    const counts = await store.getAdminLetterCounts();
    return res.json({ ok: true, id, counts });
  } catch (err) {
    return handleApiError(res, err, 'Could not delete letter.');
  }
});

// Reject unknown API routes with JSON 404
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// Serve built frontend when running self-hosted outside Vercel
if (!process.env.VERCEL && fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR, { maxAge: '1h', index: false }));
  app.get('/{*splat}', (req, res) => {
    if (req.path.startsWith('/uploads/')) {
      return res.status(404).end();
    }
    return res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

// Start HTTP listener only when running as a standalone Node server
if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`VI-Sanchika server listening on http://localhost:${PORT} (db: ${getActiveDbMode()}, blob: ${isBlobConfigured() ? 'on' : 'off'})`);
    if (!isAdminConfigured) {
      console.log('Note: Curator moderation endpoints are disabled until ADMIN_TOKEN is set (>= 12 chars) in .env');
    }
  });
}

export default app;
