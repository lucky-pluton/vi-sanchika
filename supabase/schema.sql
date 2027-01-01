-- Optional Supabase / PostgreSQL schema reference for VI-Sanchika (वि-संचिका)
-- Run this in the Supabase SQL Editor if deploying the frontend with Supabase Storage & Database.

create extension if not exists pgcrypto;

create table if not exists public.memory_entries (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 2 and 80),
  memory_2026 text not null check (char_length(btrim(memory_2026)) between 10 and 2500),
  resolution_2027 text not null check (char_length(btrim(resolution_2027)) between 10 and 1500),
  photos jsonb not null default '[]'::jsonb,
  submission_token text unique,
  is_hidden boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_memory_entries_visible_created
  on public.memory_entries (is_hidden, created_at desc);

alter table public.memory_entries enable row level security;

-- Public visitors can read only non-hidden entries
create policy "Public can read visible memory entries"
  on public.memory_entries
  for select
  to anon, authenticated
  using (is_hidden = false);

-- Public visitors can insert new entries, never update or delete existing ones
create policy "Public can submit new memory entries"
  on public.memory_entries
  for insert
  to anon, authenticated
  with check (is_hidden = false);

-- Storage bucket note:
-- Create a bucket named `memory-photos` (public read, max 5 MB, allowed MIME types: image/jpeg, image/png, image/webp).

-- =============================================================================
-- Separate table for anonymous letters: अनकहे ख़त (The Unsaid Letters)
-- Intentionally stores NO sender name, email, phone, IP, or identifying metadata.
-- =============================================================================

create table if not exists public.unsaid_letters (
  id uuid primary key default gen_random_uuid(),
  recipient_type text not null default 'person'
    check (recipient_type in ('person', 'team', 'community')),
  recipient_name text not null check (char_length(btrim(recipient_name)) between 2 and 80),
  recipient_normalized text not null,
  content text not null check (char_length(btrim(content)) between 15 and 3000),
  submission_token text unique,
  moderation_status text not null default 'pending'
    check (moderation_status in ('pending', 'approved', 'hidden')),
  created_at timestamptz not null default now()
);

create index if not exists idx_unsaid_letters_status_created
  on public.unsaid_letters (moderation_status, created_at desc);

create index if not exists idx_unsaid_letters_recipient_norm
  on public.unsaid_letters (moderation_status, recipient_normalized);

alter table public.unsaid_letters enable row level security;

-- Public visitors can read only approved letters
create policy "Public can read approved unsaid letters"
  on public.unsaid_letters
  for select
  to anon, authenticated
  using (moderation_status = 'approved');

-- Public visitors can submit letters published immediately as 'approved' (moderated post-publish by curator)
create policy "Public can submit approved unsaid letters"
  on public.unsaid_letters
  for insert
  to anon, authenticated
  with check (moderation_status = 'approved');
