import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.join(__dirname, 'data');

export const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
export const DB_PATH = path.join(DATA_DIR, 'vi-sanchika.sqlite');

// Ensure directories exist before opening the database
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

export const db = new DatabaseSync(DB_PATH);

// Enable WAL mode for better concurrent read/write performance & enforce constraints
db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS entries (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    memory_2026 TEXT NOT NULL,
    resolution_2027 TEXT NOT NULL,
    photos_json TEXT NOT NULL DEFAULT '[]',
    submission_token TEXT UNIQUE,
    is_hidden INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_entries_created_at
    ON entries (is_hidden, created_at DESC);

  CREATE INDEX IF NOT EXISTS idx_entries_name
    ON entries (name COLLATE NOCASE);

  -- Separate table for anonymous letters (अनकहे ख़त).
  -- Intentionally stores NO sender name, email, phone, IP, or user-agent.
  CREATE TABLE IF NOT EXISTS unsaid_letters (
    id TEXT PRIMARY KEY,
    recipient_type TEXT NOT NULL DEFAULT 'person'
      CHECK (recipient_type IN ('person', 'team', 'community')),
    recipient_name TEXT NOT NULL,
    recipient_normalized TEXT NOT NULL,
    content TEXT NOT NULL,
    submission_token TEXT UNIQUE,
    moderation_status TEXT NOT NULL DEFAULT 'pending'
      CHECK (moderation_status IN ('pending', 'approved', 'hidden')),
    created_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_letters_status_created
    ON unsaid_letters (moderation_status, created_at DESC);

  CREATE INDEX IF NOT EXISTS idx_letters_recipient_norm
    ON unsaid_letters (moderation_status, recipient_normalized);
`);

// Safe migration if unsaid_letters was created earlier without recipient_type
const letterColumns = db.prepare('PRAGMA table_info(unsaid_letters)').all();
if (!letterColumns.some((col) => col.name === 'recipient_type')) {
  db.exec(
    "ALTER TABLE unsaid_letters ADD COLUMN recipient_type TEXT NOT NULL DEFAULT 'person' CHECK (recipient_type IN ('person', 'team', 'community'))"
  );
}

function parsePhotos(photosJson) {
  try {
    const parsed = JSON.parse(photosJson || '[]');
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((p) => p && typeof p.key === 'string' && typeof p.url === 'string')
      .map((p) => ({
        key: p.key,
        url: p.url,
        mimeType: typeof p.mimeType === 'string' ? p.mimeType : 'image/jpeg',
      }));
  } catch {
    return [];
  }
}

export function formatPublicEntry(row) {
  return {
    id: row.id,
    name: row.name,
    memory2026: row.memory_2026,
    resolution2027: row.resolution_2027,
    photos: parsePhotos(row.photos_json),
    createdAt: row.created_at,
  };
}

export function formatAdminEntry(row) {
  return {
    ...formatPublicEntry(row),
    isHidden: Boolean(row.is_hidden),
  };
}

export function listPublicEntries(searchQuery = '') {
  const trimmed = String(searchQuery || '').trim();
  if (trimmed.length > 0) {
    const escaped = trimmed.replaceAll('\\', '\\\\').replaceAll('%', '\\%').replaceAll('_', '\\_');
    const stmt = db.prepare(`
      SELECT id, name, memory_2026, resolution_2027, photos_json, created_at
      FROM entries
      WHERE is_hidden = 0
        AND name LIKE ? ESCAPE '\\' COLLATE NOCASE
      ORDER BY created_at DESC
    `);
    return stmt.all(`%${escaped}%`).map(formatPublicEntry);
  }

  const stmt = db.prepare(`
    SELECT id, name, memory_2026, resolution_2027, photos_json, created_at
    FROM entries
    WHERE is_hidden = 0
    ORDER BY created_at DESC
  `);
  return stmt.all().map(formatPublicEntry);
}

export function countPublicEntries() {
  const row = db.prepare('SELECT COUNT(*) AS total FROM entries WHERE is_hidden = 0').get();
  return Number(row?.total ?? 0);
}

export function getPublicEntryById(id) {
  const row = db
    .prepare(
      `SELECT id, name, memory_2026, resolution_2027, photos_json, created_at
       FROM entries
       WHERE id = ? AND is_hidden = 0`
    )
    .get(id);
  return row ? formatPublicEntry(row) : null;
}

export function getEntryBySubmissionToken(token) {
  if (!token) return null;
  const row = db
    .prepare(
      `SELECT id, name, memory_2026, resolution_2027, photos_json, created_at
       FROM entries
       WHERE submission_token = ?`
    )
    .get(token);
  return row ? formatPublicEntry(row) : null;
}

export function insertEntry({ id, name, memory2026, resolution2027, photos, submissionToken, createdAt }) {
  const stmt = db.prepare(`
    INSERT INTO entries (id, name, memory_2026, resolution_2027, photos_json, submission_token, is_hidden, created_at)
    VALUES (?, ?, ?, ?, ?, ?, 0, ?)
  `);
  stmt.run(
    id,
    name,
    memory2026,
    resolution2027,
    JSON.stringify(photos),
    submissionToken || null,
    createdAt
  );
  return {
    id,
    name,
    memory2026,
    resolution2027,
    photos,
    createdAt,
  };
}

export function listAllEntriesForAdmin() {
  const stmt = db.prepare(`
    SELECT id, name, memory_2026, resolution_2027, photos_json, is_hidden, created_at
    FROM entries
    ORDER BY created_at DESC
  `);
  return stmt.all().map(formatAdminEntry);
}

export function setEntryVisibility(id, isHidden) {
  const stmt = db.prepare('UPDATE entries SET is_hidden = ? WHERE id = ?');
  const result = stmt.run(isHidden ? 1 : 0, id);
  if (result.changes === 0) return null;
  const row = db
    .prepare(
      `SELECT id, name, memory_2026, resolution_2027, photos_json, is_hidden, created_at
       FROM entries
       WHERE id = ?`
    )
    .get(id);
  return row ? formatAdminEntry(row) : null;
}

export function deleteEntryById(id) {
  const row = db.prepare('SELECT id, photos_json FROM entries WHERE id = ?').get(id);
  if (!row) return null;
  db.prepare('DELETE FROM entries WHERE id = ?').run(id);
  return {
    id: row.id,
    photos: parsePhotos(row.photos_json),
  };
}

// ---------------------------------------------------------------------------
// Anonymous Letters (अनकहे ख़त)
// Intentionally stores zero sender-identifying metadata.
// ---------------------------------------------------------------------------

export function formatPublicLetter(row) {
  return {
    id: row.id,
    recipientType: row.recipient_type || 'person',
    recipientName: row.recipient_name,
    content: row.content,
    createdAt: row.created_at,
  };
}

export function formatAdminLetter(row) {
  return {
    id: row.id,
    recipientType: row.recipient_type || 'person',
    recipientName: row.recipient_name,
    content: row.content,
    moderationStatus: row.moderation_status,
    createdAt: row.created_at,
  };
}

export function listApprovedLetters(recipientQuery = '') {
  const normalized = String(recipientQuery || '')
    .normalize('NFC')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

  if (normalized.length > 0) {
    const escaped = normalized.replaceAll('\\', '\\\\').replaceAll('%', '\\%').replaceAll('_', '\\_');
    const stmt = db.prepare(`
      SELECT id, recipient_type, recipient_name, content, created_at
      FROM unsaid_letters
      WHERE moderation_status = 'approved'
        AND recipient_normalized LIKE ? ESCAPE '\\'
      ORDER BY created_at DESC
    `);
    return stmt.all(`%${escaped}%`).map(formatPublicLetter);
  }

  const stmt = db.prepare(`
    SELECT id, recipient_type, recipient_name, content, created_at
    FROM unsaid_letters
    WHERE moderation_status = 'approved'
    ORDER BY created_at DESC
  `);
  return stmt.all().map(formatPublicLetter);
}

export function countApprovedLetters() {
  const row = db
    .prepare("SELECT COUNT(*) AS total FROM unsaid_letters WHERE moderation_status = 'approved'")
    .get();
  return Number(row?.total ?? 0);
}

export function getApprovedLetterById(id) {
  const row = db
    .prepare(
      `SELECT id, recipient_type, recipient_name, content, created_at
       FROM unsaid_letters
       WHERE id = ? AND moderation_status = 'approved'`
    )
    .get(id);
  return row ? formatPublicLetter(row) : null;
}

export function getLetterReceiptBySubmissionToken(token) {
  if (!token) return null;
  const row = db
    .prepare(
      `SELECT id, recipient_type, recipient_name, created_at
       FROM unsaid_letters
       WHERE submission_token = ?`
    )
    .get(token);
  if (!row) return null;
  return {
    id: row.id,
    recipientType: row.recipient_type || 'person',
    recipientName: row.recipient_name,
    createdAt: row.created_at,
  };
}

export function insertUnsaidLetter({
  id,
  recipientType,
  recipientName,
  recipientNormalized,
  content,
  submissionToken,
  createdAt,
}) {
  const stmt = db.prepare(`
    INSERT INTO unsaid_letters (
      id,
      recipient_type,
      recipient_name,
      recipient_normalized,
      content,
      submission_token,
      moderation_status,
      created_at
    )
    VALUES (?, ?, ?, ?, ?, ?, 'approved', ?)
  `);
  stmt.run(
    id,
    recipientType || 'person',
    recipientName,
    recipientNormalized,
    content,
    submissionToken || null,
    createdAt
  );
  return {
    id,
    recipientType: recipientType || 'person',
    recipientName,
    createdAt,
  };
}

export function listLettersForAdmin(statusFilter = '') {
  const validStatuses = new Set(['pending', 'approved', 'hidden']);
  if (validStatuses.has(statusFilter)) {
    const stmt = db.prepare(`
      SELECT id, recipient_type, recipient_name, content, moderation_status, created_at
      FROM unsaid_letters
      WHERE moderation_status = ?
      ORDER BY created_at DESC
    `);
    return stmt.all(statusFilter).map(formatAdminLetter);
  }
  const stmt = db.prepare(`
    SELECT id, recipient_type, recipient_name, content, moderation_status, created_at
    FROM unsaid_letters
    ORDER BY
      CASE moderation_status
        WHEN 'pending' THEN 0
        WHEN 'approved' THEN 1
        ELSE 2
      END,
      created_at DESC
  `);
  return stmt.all().map(formatAdminLetter);
}

export function getAdminLetterCounts() {
  const rows = db
    .prepare(
      `SELECT moderation_status AS status, COUNT(*) AS count
       FROM unsaid_letters
       GROUP BY moderation_status`
    )
    .all();
  const counts = { pending: 0, approved: 0, hidden: 0, total: 0 };
  for (const row of rows) {
    if (row.status === 'pending' || row.status === 'approved' || row.status === 'hidden') {
      counts[row.status] = Number(row.count);
      counts.total += Number(row.count);
    }
  }
  return counts;
}

export function updateLetterModerationStatus(id, status) {
  const stmt = db.prepare('UPDATE unsaid_letters SET moderation_status = ? WHERE id = ?');
  const result = stmt.run(status, id);
  if (result.changes === 0) return null;
  const row = db
    .prepare(
      `SELECT id, recipient_type, recipient_name, content, moderation_status, created_at
       FROM unsaid_letters
       WHERE id = ?`
    )
    .get(id);
  return row ? formatAdminLetter(row) : null;
}

export function deleteLetterById(id) {
  const result = db.prepare('DELETE FROM unsaid_letters WHERE id = ?').run(id);
  return result.changes > 0;
}
