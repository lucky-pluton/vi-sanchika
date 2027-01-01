import 'dotenv/config';
import express from 'express';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import multer from 'multer';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  UPLOADS_DIR,
  countApprovedLetters,
  countPublicEntries,
  deleteEntryById,
  deleteLetterById,
  getAdminLetterCounts,
  getApprovedLetterById,
  getEntryBySubmissionToken,
  getLetterReceiptBySubmissionToken,
  getPublicEntryById,
  insertEntry,
  insertUnsaidLetter,
  listAllEntriesForAdmin,
  listApprovedLetters,
  listLettersForAdmin,
  listPublicEntries,
  setEntryVisibility,
  updateLetterModerationStatus,
} from './db.js';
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

// Security headers with fonts & local images allowed
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'same-origin' },
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        imgSrc: ["'self'", 'data:', 'blob:'],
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

// Parse JSON for small API endpoints (admin visibility toggle, etc.)
app.use(express.json({ limit: '64kb' }));

// CORS allowlist (same-origin by default; configure ALLOWED_ORIGINS if hosting frontend separately)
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

const adminLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Too many curator requests. Please wait a few minutes and try again.' },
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

// Configure multer to hold validated uploads in memory so we can inspect magic bytes before saving to disk
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: LIMITS.MAX_PHOTO_BYTES,
    files: LIMITS.MAX_PHOTOS,
    fieldSize: 16 * 1024, // 16 KB per text field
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

function cleanupSavedFiles(files) {
  for (const file of files) {
    try {
      const target = path.join(UPLOADS_DIR, file.key);
      if (fs.existsSync(target)) {
        fs.unlinkSync(target);
      }
    } catch {
      // Ignore cleanup errors
    }
  }
}

function timingSafeCompare(a, b) {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function requireAdmin(req, res, next) {
  if (!isAdminConfigured) {
    return res.status(503).json({
      error: 'Curator moderation is not enabled yet. Set a strong ADMIN_TOKEN in your server .env file to manage entries.',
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

// Serve uploaded photos safely with strict filename check & nosniff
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

// Health & metadata check
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'vi-sanchika',
    entryCount: countPublicEntries(),
    letterCount: countApprovedLetters(),
    curatorEnabled: isAdminConfigured,
  });
});

// Public: list entries (newest first, optional name search)
app.get('/api/entries', (req, res) => {
  try {
    const query = typeof req.query.q === 'string' ? req.query.q.slice(0, 80) : '';
    const entries = listPublicEntries(query);
    return res.json({
      entries,
      total: countPublicEntries(),
    });
  } catch (err) {
    console.error('Failed to list entries:', err);
    return res.status(500).json({ error: 'Unable to open the memory book right now. Please try again.' });
  }
});

// Public: fetch single entry
app.get('/api/entries/:id', (req, res) => {
  const { id } = req.params;
  if (!isValidUuid(id)) {
    return res.status(404).json({ error: 'Memory page not found.' });
  }
  try {
    const entry = getPublicEntryById(id);
    if (!entry) {
      return res.status(404).json({ error: 'Memory page not found.' });
    }
    return res.json({ entry });
  } catch (err) {
    console.error('Failed to read entry:', err);
    return res.status(500).json({ error: 'Unable to load this memory page.' });
  }
});

// Public: submit a new journal entry with up to 3 optional photographs
app.post('/api/entries', createEntryLimiter, (req, res) => {
  upload.array('photos', LIMITS.MAX_PHOTOS)(req, res, (uploadErr) => {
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

    // Idempotency check to prevent accidental duplicate submissions
    if (submissionToken) {
      const existing = getEntryBySubmissionToken(submissionToken);
      if (existing) {
        return res.status(200).json({ entry: existing, duplicate: true });
      }
    }

    const files = Array.isArray(req.files) ? req.files : [];
    const savedPhotos = [];

    try {
      for (const file of files) {
        const detected = detectImageType(file.buffer);
        if (!detected) {
          cleanupSavedFiles(savedPhotos);
          return res.status(400).json({
            error: 'One of the uploaded files is not a valid JPG, PNG, or WEBP image.',
          });
        }
        const key = `${crypto.randomUUID()}${detected.ext}`;
        const destPath = path.join(UPLOADS_DIR, key);
        fs.writeFileSync(destPath, file.buffer, { flag: 'wx' });
        savedPhotos.push({
          key,
          url: `/uploads/${key}`,
          mimeType: detected.mimeType,
        });
      }

      const entry = insertEntry({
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
      cleanupSavedFiles(savedPhotos);
      if (String(err?.message || '').includes('UNIQUE constraint failed') && submissionToken) {
        const existing = getEntryBySubmissionToken(submissionToken);
        if (existing) {
          return res.status(200).json({ entry: existing, duplicate: true });
        }
      }
      console.error('Failed to create entry:', err);
      return res.status(500).json({ error: 'We could not save your memory page right now. Please try again.' });
    }
  });
});

// Admin moderation routes (protected by ADMIN_TOKEN)
app.get('/api/admin/entries', adminLimiter, requireAdmin, (_req, res) => {
  try {
    const entries = listAllEntriesForAdmin();
    return res.json({ entries });
  } catch (err) {
    console.error('Admin list error:', err);
    return res.status(500).json({ error: 'Unable to load entries for moderation.' });
  }
});

app.patch('/api/admin/entries/:id/visibility', adminLimiter, requireAdmin, (req, res) => {
  const { id } = req.params;
  if (!isValidUuid(id)) {
    return res.status(404).json({ error: 'Entry not found.' });
  }
  const isHidden = Boolean(req.body?.isHidden);
  try {
    const updated = setEntryVisibility(id, isHidden);
    if (!updated) {
      return res.status(404).json({ error: 'Entry not found.' });
    }
    return res.json({ entry: updated });
  } catch (err) {
    console.error('Admin visibility error:', err);
    return res.status(500).json({ error: 'Could not update entry visibility.' });
  }
});

app.delete('/api/admin/entries/:id', adminLimiter, requireAdmin, (req, res) => {
  const { id } = req.params;
  if (!isValidUuid(id)) {
    return res.status(404).json({ error: 'Entry not found.' });
  }
  try {
    const deleted = deleteEntryById(id);
    if (!deleted) {
      return res.status(404).json({ error: 'Entry not found.' });
    }
    cleanupSavedFiles(deleted.photos);
    return res.json({ ok: true, id: deleted.id });
  } catch (err) {
    console.error('Admin delete error:', err);
    return res.status(500).json({ error: 'Could not delete entry.' });
  }
});

// ---------------------------------------------------------------------------
// Anonymous Letters API (अनकहे ख़त)
// Intentionally collects and returns zero sender-identifying metadata.
// ---------------------------------------------------------------------------

// Public: list ONLY approved letters, optionally filtered by recipient name (case-insensitive)
app.get('/api/letters', (req, res) => {
  try {
    const recipient = typeof req.query.recipient === 'string' ? req.query.recipient.slice(0, 80) : '';
    const letters = listApprovedLetters(recipient);
    const total = countApprovedLetters();
    const trimmedQuery = recipient.trim();
    return res.json({
      letters,
      total,
      recipientQuery: trimmedQuery,
      matchCount: trimmedQuery ? letters.length : total,
    });
  } catch (err) {
    console.error('Failed to list approved letters:', err);
    return res.status(500).json({ error: 'Unable to open the letter box right now. Please try again.' });
  }
});

// Public: fetch single approved letter
app.get('/api/letters/:id', (req, res) => {
  const { id } = req.params;
  if (!isValidUuid(id)) {
    return res.status(404).json({ error: 'Letter not found.' });
  }
  try {
    const letter = getApprovedLetterById(id);
    if (!letter) {
      return res.status(404).json({ error: 'Letter not found.' });
    }
    return res.json({ letter });
  } catch (err) {
    console.error('Failed to load letter:', err);
    return res.status(500).json({ error: 'Unable to open this letter right now.' });
  }
});

// Public: submit a new anonymous letter (stored as 'pending' until curator review)
app.post('/api/letters', createLetterLimiter, (req, res) => {
  // Silent honeypot protection against automated spam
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

  // Idempotency check prevents accidental duplicate submissions
  if (submissionToken) {
    const existing = getLetterReceiptBySubmissionToken(submissionToken);
    if (existing) {
      return res.status(200).json({ receipt: existing, duplicate: true });
    }
  }

  try {
    const receipt = insertUnsaidLetter({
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
    if (String(err?.message || '').includes('UNIQUE constraint failed') && submissionToken) {
      const existing = getLetterReceiptBySubmissionToken(submissionToken);
      if (existing) {
        return res.status(200).json({ receipt: existing, duplicate: true });
      }
    }
    console.error('Failed to save anonymous letter:', err);
    return res.status(500).json({ error: 'We could not save your letter right now. Please try again.' });
  }
});

// Admin: list letters for moderation
app.get('/api/admin/letters', adminLimiter, requireAdmin, (req, res) => {
  try {
    const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
    const letters = listLettersForAdmin(status);
    const counts = getAdminLetterCounts();
    return res.json({ letters, counts });
  } catch (err) {
    console.error('Admin letters list error:', err);
    return res.status(500).json({ error: 'Unable to load letters for moderation.' });
  }
});

// Admin: update letter moderation status ('pending' | 'approved' | 'hidden')
app.patch('/api/admin/letters/:id/status', adminLimiter, requireAdmin, (req, res) => {
  const { id } = req.params;
  if (!isValidUuid(id)) {
    return res.status(404).json({ error: 'Letter not found.' });
  }
  const status = typeof req.body?.status === 'string' ? req.body.status.trim() : '';
  if (status !== 'pending' && status !== 'approved' && status !== 'hidden') {
    return res.status(400).json({ error: 'Status must be pending, approved, or hidden.' });
  }
  try {
    const updated = updateLetterModerationStatus(id, status);
    if (!updated) {
      return res.status(404).json({ error: 'Letter not found.' });
    }
    const counts = getAdminLetterCounts();
    return res.json({ letter: updated, counts });
  } catch (err) {
    console.error('Admin letter status error:', err);
    return res.status(500).json({ error: 'Could not update letter status.' });
  }
});

// Admin: permanently delete a letter
app.delete('/api/admin/letters/:id', adminLimiter, requireAdmin, (req, res) => {
  const { id } = req.params;
  if (!isValidUuid(id)) {
    return res.status(404).json({ error: 'Letter not found.' });
  }
  try {
    const deleted = deleteLetterById(id);
    if (!deleted) {
      return res.status(404).json({ error: 'Letter not found.' });
    }
    const counts = getAdminLetterCounts();
    return res.json({ ok: true, id, counts });
  } catch (err) {
    console.error('Admin letter delete error:', err);
    return res.status(500).json({ error: 'Could not delete letter.' });
  }
});

// Reject unknown API routes with JSON 404
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// Serve built frontend in production
if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR, { maxAge: '1h', index: false }));
  app.get('/{*splat}', (req, res) => {
    if (req.path.startsWith('/uploads/')) {
      return res.status(404).end();
    }
    return res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`VI-Sanchika server listening on http://localhost:${PORT}`);
  if (!isAdminConfigured) {
    console.log('Note: Curator moderation endpoints are disabled until ADMIN_TOKEN is set (>= 12 chars) in .env');
  }
});
