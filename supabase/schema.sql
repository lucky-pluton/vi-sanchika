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
