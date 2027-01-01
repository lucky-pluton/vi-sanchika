import { isPostgresConfigured } from './db-postgres.js';
import { isSupabaseConfigured } from './db-supabase.js';

export class DatabaseNotConfiguredError extends Error {
  constructor() {
    super(
      'Database is not connected yet. Connect a Postgres database (such as Supabase or Neon) in Vercel Project Settings → Storage to persist memories and letters.'
    );
    this.name = 'DatabaseNotConfiguredError';
    this.status = 503;
  }
}

let cachedAdapter = null;

export function getActiveDbMode() {
  if (isPostgresConfigured()) return 'postgres';
  if (isSupabaseConfigured()) return 'supabase';
  if (process.env.VERCEL) return 'unconfigured';
  return 'sqlite';
}

export async function getStore() {
  if (cachedAdapter) return cachedAdapter;

  if (isPostgresConfigured()) {
    cachedAdapter = await import('./db-postgres.js');
    return cachedAdapter;
  }

  if (isSupabaseConfigured()) {
    cachedAdapter = await import('./db-supabase.js');
    return cachedAdapter;
  }

  // Never fall back to ephemeral SQLite on Vercel production
  if (process.env.VERCEL) {
    throw new DatabaseNotConfiguredError();
  }

  // Lazy-load node:sqlite only for local development / self-hosted Node servers
  cachedAdapter = await import('./db.js');
  return cachedAdapter;
}
