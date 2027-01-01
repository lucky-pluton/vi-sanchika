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
`);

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
