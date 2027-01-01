import { Pool } from 'pg';
import { attachDatabasePool } from '@vercel/functions';

let pool = null;
let schemaReadyPromise = null;

function getConnectionString() {
  return (
    process.env.DATABASE_URL_POOLED ||
    process.env.POSTGRES_URL ||
    process.env.POSTGRES_PRISMA_URL ||
    process.env.DATABASE_URL ||
    ''
  ).trim();
}

export function isPostgresConfigured() {
  return getConnectionString().length > 0;
}

function getPool() {
  if (pool) return pool;
  const connectionString = getConnectionString();
  if (!connectionString) {
    throw new Error('DATABASE_URL is not configured.');
  }

  const isLocal =
    connectionString.includes('localhost') || connectionString.includes('127.0.0.1');

  pool = new Pool({
    connectionString,
    max: 5,
    idleTimeoutMillis: 15000,
    connectionTimeoutMillis: 10000,
    ...(isLocal ? {} : { ssl: { rejectUnauthorized: false } }),
  });

  if (process.env.VERCEL) {
    attachDatabasePool(pool);
  }

  return pool;
}

async function ensureSchema() {
  if (!schemaReadyPromise) {
    schemaReadyPromise = (async () => {
      const p = getPool();
      await p.query(`
        CREATE TABLE IF NOT EXISTS memory_entries (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          memory_2026 TEXT NOT NULL,
          resolution_2027 TEXT NOT NULL,
          photos_json TEXT NOT NULL DEFAULT '[]',
          submission_token TEXT UNIQUE,
          is_hidden BOOLEAN NOT NULL DEFAULT FALSE,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE INDEX IF NOT EXISTS idx_pg_entries_created_at
          ON memory_entries (is_hidden, created_at DESC);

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
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE INDEX IF NOT EXISTS idx_pg_letters_status_created
          ON unsaid_letters (moderation_status, created_at DESC);

        CREATE INDEX IF NOT EXISTS idx_pg_letters_recipient_norm
          ON unsaid_letters (moderation_status, recipient_normalized);
      `);
    })().catch((err) => {
      // Allow retry on next invocation if initial cold-start query failed
      schemaReadyPromise = null;
      throw err;
    });
  }
  return schemaReadyPromise;
}

function parsePhotos(photosJson) {
  try {
    const parsed = typeof photosJson === 'string' ? JSON.parse(photosJson || '[]') : photosJson;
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

function toIso(val) {
  return val instanceof Date ? val.toISOString() : String(val);
}

function formatPublicEntry(row) {
  return {
    id: row.id,
    name: row.name,
    memory2026: row.memory_2026,
    resolution2027: row.resolution_2027,
    photos: parsePhotos(row.photos_json),
    createdAt: toIso(row.created_at),
  };
}

function formatAdminEntry(row) {
  return {
    ...formatPublicEntry(row),
    isHidden: Boolean(row.is_hidden),
  };
}

function formatPublicLetter(row) {
  return {
    id: row.id,
    recipientType: row.recipient_type || 'person',
    recipientName: row.recipient_name,
    content: row.content,
    createdAt: toIso(row.created_at),
  };
}

function formatAdminLetter(row) {
  return {
    ...formatPublicLetter(row),
    moderationStatus: row.moderation_status,
  };
}

export async function listPublicEntries(searchQuery = '') {
  await ensureSchema();
  const p = getPool();
  const trimmed = String(searchQuery || '').trim();
  if (trimmed.length > 0) {
    const escaped = trimmed.replaceAll('\\', '\\\\').replaceAll('%', '\\%').replaceAll('_', '\\_');
    const { rows } = await p.query(
      `SELECT id, name, memory_2026, resolution_2027, photos_json, created_at
       FROM memory_entries
       WHERE is_hidden = FALSE AND name ILIKE $1 ESCAPE '\\'
       ORDER BY created_at DESC`,
      [`%${escaped}%`]
    );
    return rows.map(formatPublicEntry);
  }
  const { rows } = await p.query(
    `SELECT id, name, memory_2026, resolution_2027, photos_json, created_at
     FROM memory_entries
     WHERE is_hidden = FALSE
     ORDER BY created_at DESC`
  );
  return rows.map(formatPublicEntry);
}

export async function countPublicEntries() {
  await ensureSchema();
  const { rows } = await getPool().query(
    'SELECT COUNT(*)::int AS total FROM memory_entries WHERE is_hidden = FALSE'
  );
  return Number(rows[0]?.total ?? 0);
}

export async function getPublicEntryById(id) {
  await ensureSchema();
  const { rows } = await getPool().query(
    `SELECT id, name, memory_2026, resolution_2027, photos_json, created_at
     FROM memory_entries
     WHERE id = $1 AND is_hidden = FALSE`,
    [id]
  );
  return rows[0] ? formatPublicEntry(rows[0]) : null;
}

export async function getEntryBySubmissionToken(token) {
  if (!token) return null;
  await ensureSchema();
  const { rows } = await getPool().query(
    `SELECT id, name, memory_2026, resolution_2027, photos_json, created_at
     FROM memory_entries
     WHERE submission_token = $1`,
    [token]
  );
  return rows[0] ? formatPublicEntry(rows[0]) : null;
}

export async function insertEntry({
  id,
  name,
  memory2026,
  resolution2027,
  photos,
  submissionToken,
  createdAt,
}) {
  await ensureSchema();
  await getPool().query(
    `INSERT INTO memory_entries (id, name, memory_2026, resolution_2027, photos_json, submission_token, is_hidden, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, FALSE, $7)`,
    [id, name, memory2026, resolution2027, JSON.stringify(photos), submissionToken || null, createdAt]
  );
  return { id, name, memory2026, resolution2027, photos, createdAt };
}

export async function listAllEntriesForAdmin() {
  await ensureSchema();
  const { rows } = await getPool().query(
    `SELECT id, name, memory_2026, resolution_2027, photos_json, is_hidden, created_at
     FROM memory_entries
     ORDER BY created_at DESC`
  );
  return rows.map(formatAdminEntry);
}

export async function setEntryVisibility(id, isHidden) {
  await ensureSchema();
  const { rows } = await getPool().query(
    `UPDATE memory_entries
     SET is_hidden = $1
     WHERE id = $2
     RETURNING id, name, memory_2026, resolution_2027, photos_json, is_hidden, created_at`,
    [Boolean(isHidden), id]
  );
  return rows[0] ? formatAdminEntry(rows[0]) : null;
}

export async function deleteEntryById(id) {
  await ensureSchema();
  const { rows } = await getPool().query(
    'DELETE FROM memory_entries WHERE id = $1 RETURNING id, photos_json',
    [id]
  );
  if (!rows[0]) return null;
  return { id: rows[0].id, photos: parsePhotos(rows[0].photos_json) };
}

export async function listApprovedLetters(recipientQuery = '') {
  await ensureSchema();
  const p = getPool();
  const normalized = String(recipientQuery || '')
    .normalize('NFC')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

  if (normalized.length > 0) {
    const escaped = normalized.replaceAll('\\', '\\\\').replaceAll('%', '\\%').replaceAll('_', '\\_');
    const { rows } = await p.query(
      `SELECT id, recipient_type, recipient_name, content, created_at
       FROM unsaid_letters
       WHERE moderation_status = 'approved'
         AND recipient_normalized LIKE $1 ESCAPE '\\'
       ORDER BY created_at DESC`,
      [`%${escaped}%`]
    );
    return rows.map(formatPublicLetter);
  }

  const { rows } = await p.query(
    `SELECT id, recipient_type, recipient_name, content, created_at
     FROM unsaid_letters
     WHERE moderation_status = 'approved'
     ORDER BY created_at DESC`
  );
  return rows.map(formatPublicLetter);
}

export async function countApprovedLetters() {
  await ensureSchema();
  const { rows } = await getPool().query(
    "SELECT COUNT(*)::int AS total FROM unsaid_letters WHERE moderation_status = 'approved'"
  );
  return Number(rows[0]?.total ?? 0);
}

export async function getApprovedLetterById(id) {
  await ensureSchema();
  const { rows } = await getPool().query(
    `SELECT id, recipient_type, recipient_name, content, created_at
     FROM unsaid_letters
     WHERE id = $1 AND moderation_status = 'approved'`,
    [id]
  );
  return rows[0] ? formatPublicLetter(rows[0]) : null;
}

export async function getLetterReceiptBySubmissionToken(token) {
  if (!token) return null;
  await ensureSchema();
  const { rows } = await getPool().query(
    `SELECT id, recipient_type, recipient_name, created_at
     FROM unsaid_letters
     WHERE submission_token = $1`,
    [token]
  );
  if (!rows[0]) return null;
  return {
    id: rows[0].id,
    recipientType: rows[0].recipient_type || 'person',
    recipientName: rows[0].recipient_name,
    createdAt: toIso(rows[0].created_at),
  };
}

export async function insertUnsaidLetter({
  id,
  recipientType,
  recipientName,
  recipientNormalized,
  content,
  submissionToken,
  createdAt,
}) {
  await ensureSchema();
  await getPool().query(
    `INSERT INTO unsaid_letters (id, recipient_type, recipient_name, recipient_normalized, content, submission_token, moderation_status, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, 'approved', $7)`,
    [
      id,
      recipientType || 'person',
      recipientName,
      recipientNormalized,
      content,
      submissionToken || null,
      createdAt,
    ]
  );
  return {
    id,
    recipientType: recipientType || 'person',
    recipientName,
    createdAt,
  };
}

export async function listLettersForAdmin(statusFilter = '') {
  await ensureSchema();
  const p = getPool();
  const validStatuses = new Set(['pending', 'approved', 'hidden']);
  if (validStatuses.has(statusFilter)) {
    const { rows } = await p.query(
      `SELECT id, recipient_type, recipient_name, content, moderation_status, created_at
       FROM unsaid_letters
       WHERE moderation_status = $1
       ORDER BY created_at DESC`,
      [statusFilter]
    );
    return rows.map(formatAdminLetter);
  }
  const { rows } = await p.query(
    `SELECT id, recipient_type, recipient_name, content, moderation_status, created_at
     FROM unsaid_letters
     ORDER BY
       CASE moderation_status
         WHEN 'pending' THEN 0
         WHEN 'approved' THEN 1
         ELSE 2
       END,
       created_at DESC`
  );
  return rows.map(formatAdminLetter);
}

export async function getAdminLetterCounts() {
  await ensureSchema();
  const { rows } = await getPool().query(
    `SELECT moderation_status AS status, COUNT(*)::int AS count
     FROM unsaid_letters
     GROUP BY moderation_status`
  );
  const counts = { pending: 0, approved: 0, hidden: 0, total: 0 };
  for (const row of rows) {
    if (row.status === 'pending' || row.status === 'approved' || row.status === 'hidden') {
      counts[row.status] = Number(row.count);
      counts.total += Number(row.count);
    }
  }
  return counts;
}

export async function updateLetterModerationStatus(id, status) {
  await ensureSchema();
  const { rows } = await getPool().query(
    `UPDATE unsaid_letters
     SET moderation_status = $1
     WHERE id = $2
     RETURNING id, recipient_type, recipient_name, content, moderation_status, created_at`,
    [status, id]
  );
  return rows[0] ? formatAdminLetter(rows[0]) : null;
}

export async function deleteLetterById(id) {
  await ensureSchema();
  const result = await getPool().query('DELETE FROM unsaid_letters WHERE id = $1', [id]);
  return (result.rowCount ?? 0) > 0;
}
