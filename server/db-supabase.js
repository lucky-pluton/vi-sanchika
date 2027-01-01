import { createClient } from '@supabase/supabase-js';

let client = null;

function getSupabaseUrl() {
  return (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim();
}

function getSupabaseKey() {
  return (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SECRET_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    ''
  ).trim();
}

export function isSupabaseConfigured() {
  return getSupabaseUrl().length > 0 && getSupabaseKey().length > 0;
}

export function hasSupabaseAdminKey() {
  return Boolean(
    (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || '').trim()
  );
}

function getClient() {
  if (client) return client;
  const url = getSupabaseUrl();
  const key = getSupabaseKey();
  if (!url || !key) {
    throw new Error('SUPABASE_URL and SUPABASE_ANON_KEY are required.');
  }
  client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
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

function formatPublicEntry(row) {
  return {
    id: row.id,
    name: row.name,
    memory2026: row.memory_2026,
    resolution2027: row.resolution_2027,
    photos: parsePhotos(row.photos_json),
    createdAt: row.created_at,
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
    createdAt: row.created_at,
  };
}

function formatAdminLetter(row) {
  return {
    ...formatPublicLetter(row),
    moderationStatus: row.moderation_status,
  };
}

function escapeLike(val) {
  return val.replaceAll('\\', '\\\\').replaceAll('%', '\\%').replaceAll('_', '\\_');
}

function assertAdminAccess() {
  if (!hasSupabaseAdminKey()) {
    const err = new Error(
      'In-app Curator Desk requires SUPABASE_SERVICE_ROLE_KEY or POSTGRES_URL in Vercel Environment Variables. You can also manage rows directly in your Supabase Table Editor.'
    );
    err.status = 503;
    throw err;
  }
}

export async function listPublicEntries(searchQuery = '') {
  const sb = getClient();
  let query = sb
    .from('memory_entries')
    .select('id, name, memory_2026, resolution_2027, photos_json, created_at')
    .eq('is_hidden', false)
    .order('created_at', { ascending: false });

  const trimmed = String(searchQuery || '').trim();
  if (trimmed.length > 0) {
    query = query.ilike('name', `%${escapeLike(trimmed)}%`);
  }

  const { data, error } = await query;
  if (error) throw error;
  return (data || []).map(formatPublicEntry);
}

export async function countPublicEntries() {
  const sb = getClient();
  const { count, error } = await sb
    .from('memory_entries')
    .select('id', { count: 'exact', head: true })
    .eq('is_hidden', false);
  if (error) throw error;
  return Number(count ?? 0);
}

export async function getPublicEntryById(id) {
  const sb = getClient();
  const { data, error } = await sb
    .from('memory_entries')
    .select('id, name, memory_2026, resolution_2027, photos_json, created_at')
    .eq('id', id)
    .eq('is_hidden', false)
    .maybeSingle();
  if (error) throw error;
  return data ? formatPublicEntry(data) : null;
}

export async function getEntryBySubmissionToken(token) {
  if (!token) return null;
  const sb = getClient();
  const { data, error } = await sb
    .from('memory_entries')
    .select('id, name, memory_2026, resolution_2027, photos_json, created_at')
    .eq('submission_token', token)
    .eq('is_hidden', false)
    .maybeSingle();
  if (error) return null;
  return data ? formatPublicEntry(data) : null;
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
  const sb = getClient();
  const { error } = await sb.from('memory_entries').insert({
    id,
    name,
    memory_2026: memory2026,
    resolution_2027: resolution2027,
    photos_json: JSON.stringify(photos),
    submission_token: submissionToken || null,
    is_hidden: false,
    created_at: createdAt,
  });
  if (error) throw error;
  return { id, name, memory2026, resolution2027, photos, createdAt };
}

export async function listAllEntriesForAdmin() {
  assertAdminAccess();
  const sb = getClient();
  const { data, error } = await sb
    .from('memory_entries')
    .select('id, name, memory_2026, resolution_2027, photos_json, is_hidden, created_at')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data || []).map(formatAdminEntry);
}

export async function setEntryVisibility(id, isHidden) {
  assertAdminAccess();
  const sb = getClient();
  const { data, error } = await sb
    .from('memory_entries')
    .update({ is_hidden: Boolean(isHidden) })
    .eq('id', id)
    .select('id, name, memory_2026, resolution_2027, photos_json, is_hidden, created_at')
    .maybeSingle();
  if (error) throw error;
  return data ? formatAdminEntry(data) : null;
}

export async function deleteEntryById(id) {
  assertAdminAccess();
  const sb = getClient();
  const { data, error } = await sb
    .from('memory_entries')
    .delete()
    .eq('id', id)
    .select('id, photos_json')
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return { id: data.id, photos: parsePhotos(data.photos_json) };
}

export async function listApprovedLetters(recipientQuery = '') {
  const sb = getClient();
  let query = sb
    .from('unsaid_letters')
    .select('id, recipient_type, recipient_name, content, created_at')
    .eq('moderation_status', 'approved')
    .order('created_at', { ascending: false });

  const normalized = String(recipientQuery || '')
    .normalize('NFC')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

  if (normalized.length > 0) {
    query = query.like('recipient_normalized', `%${escapeLike(normalized)}%`);
  }

  const { data, error } = await query;
  if (error) throw error;
  return (data || []).map(formatPublicLetter);
}

export async function countApprovedLetters() {
  const sb = getClient();
  const { count, error } = await sb
    .from('unsaid_letters')
    .select('id', { count: 'exact', head: true })
    .eq('moderation_status', 'approved');
  if (error) throw error;
  return Number(count ?? 0);
}

export async function getApprovedLetterById(id) {
  const sb = getClient();
  const { data, error } = await sb
    .from('unsaid_letters')
    .select('id, recipient_type, recipient_name, content, created_at')
    .eq('id', id)
    .eq('moderation_status', 'approved')
    .maybeSingle();
  if (error) throw error;
  return data ? formatPublicLetter(data) : null;
}

export async function getLetterReceiptBySubmissionToken(token) {
  if (!token || !hasSupabaseAdminKey()) return null;
  const sb = getClient();
  const { data, error } = await sb
    .from('unsaid_letters')
    .select('id, recipient_type, recipient_name, created_at')
    .eq('submission_token', token)
    .maybeSingle();
  if (error || !data) return null;
  return {
    id: data.id,
    recipientType: data.recipient_type || 'person',
    recipientName: data.recipient_name,
    createdAt: data.created_at,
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
  const sb = getClient();
  // Do NOT chain .select(): anon RLS intentionally blocks reading pending letters back.
  const { error } = await sb.from('unsaid_letters').insert({
    id,
    recipient_type: recipientType || 'person',
    recipient_name: recipientName,
    recipient_normalized: recipientNormalized,
    content,
    submission_token: submissionToken || null,
    moderation_status: 'approved',
    created_at: createdAt,
  });
  if (error) throw error;
  return {
    id,
    recipientType: recipientType || 'person',
    recipientName,
    createdAt,
  };
}

export async function listLettersForAdmin(statusFilter = '') {
  assertAdminAccess();
  const sb = getClient();
  const validStatuses = new Set(['pending', 'approved', 'hidden']);
  let query = sb
    .from('unsaid_letters')
    .select('id, recipient_type, recipient_name, content, moderation_status, created_at')
    .order('created_at', { ascending: false });

  if (validStatuses.has(statusFilter)) {
    query = query.eq('moderation_status', statusFilter);
  }

  const { data, error } = await query;
  if (error) throw error;
  return (data || []).map(formatAdminLetter);
}

export async function getAdminLetterCounts() {
  assertAdminAccess();
  const sb = getClient();
  const { data, error } = await sb.from('unsaid_letters').select('moderation_status');
  if (error) throw error;
  const counts = { pending: 0, approved: 0, hidden: 0, total: 0 };
  for (const row of data || []) {
    if (
      row.moderation_status === 'pending' ||
      row.moderation_status === 'approved' ||
      row.moderation_status === 'hidden'
    ) {
      counts[row.moderation_status] += 1;
      counts.total += 1;
    }
  }
  return counts;
}

export async function updateLetterModerationStatus(id, status) {
  assertAdminAccess();
  const sb = getClient();
  const { data, error } = await sb
    .from('unsaid_letters')
    .update({ moderation_status: status })
    .eq('id', id)
    .select('id, recipient_type, recipient_name, content, moderation_status, created_at')
    .maybeSingle();
  if (error) throw error;
  return data ? formatAdminLetter(data) : null;
}

export async function deleteLetterById(id) {
  assertAdminAccess();
  const sb = getClient();
  const { data, error } = await sb
    .from('unsaid_letters')
    .delete()
    .eq('id', id)
    .select('id')
    .maybeSingle();
  if (error) throw error;
  return Boolean(data);
}
