-- Run this once in your Supabase project's SQL Editor.
-- It creates the tables for gifts, replies, and opened/redeemed state,
-- plus a public storage bucket for photos, voice notes, and videos.

create table if not exists public.gifts (
  day integer primary key check (day >= 1 and day <= 24),
  type text not null default 'letter',
  title text not null default '',
  text text not null default '',
  sign text default '',
  image text default '',
  images jsonb default '[]'::jsonb,
  tickets jsonb default '[]'::jsonb,
  audio text default '',
  video text default '',
  link jsonb default null,
  updated_at timestamptz not null default now()
);

create table if not exists public.replies (
  id uuid primary key default gen_random_uuid(),
  day integer not null check (day >= 1 and day <= 24),
  message text not null,
  reaction text default '',
  created_at timestamptz not null default now()
);

create index if not exists replies_day_idx on public.replies (day, created_at desc);

create table if not exists public.gift_states (
  day integer primary key check (day >= 1 and day <= 24),
  opened_at timestamptz default null,
  redeemed_at timestamptz default null
);

-- Ensure browser roles (anon/authenticated) have table privileges alongside RLS policies
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on table public.gifts, public.replies, public.gift_states to anon, authenticated;

-- Enable Row Level Security with open anon policies for the secret-URL static site
alter table public.gifts enable row level security;
alter table public.replies enable row level security;
alter table public.gift_states enable row level security;

drop policy if exists "Public read gifts" on public.gifts;
create policy "Public read gifts" on public.gifts for select using (true);

drop policy if exists "Public upsert gifts" on public.gifts;
create policy "Public upsert gifts" on public.gifts for insert with check (true);

drop policy if exists "Public update gifts" on public.gifts;
create policy "Public update gifts" on public.gifts for update using (true);

drop policy if exists "Public delete gifts" on public.gifts;
create policy "Public delete gifts" on public.gifts for delete using (true);

drop policy if exists "Public read replies" on public.replies;
create policy "Public read replies" on public.replies for select using (true);

drop policy if exists "Public insert replies" on public.replies;
create policy "Public insert replies" on public.replies for insert with check (true);

drop policy if exists "Public delete replies" on public.replies;
create policy "Public delete replies" on public.replies for delete using (true);

drop policy if exists "Public read gift_states" on public.gift_states;
create policy "Public read gift_states" on public.gift_states for select using (true);

drop policy if exists "Public upsert gift_states" on public.gift_states;
create policy "Public upsert gift_states" on public.gift_states for insert with check (true);

drop policy if exists "Public update gift_states" on public.gift_states;
create policy "Public update gift_states" on public.gift_states for update using (true);

-- Storage bucket for uploaded photos, voice notes, and videos
insert into storage.buckets (id, name, public)
values ('gift-media', 'gift-media', true)
on conflict (id) do nothing;

drop policy if exists "Public read gift-media" on storage.objects;
create policy "Public read gift-media" on storage.objects
  for select using (bucket_id = 'gift-media');

drop policy if exists "Public upload gift-media" on storage.objects;
create policy "Public upload gift-media" on storage.objects
  for insert with check (bucket_id = 'gift-media');

drop policy if exists "Public update gift-media" on storage.objects;
create policy "Public update gift-media" on storage.objects
  for update using (bucket_id = 'gift-media');

drop policy if exists "Public delete gift-media" on storage.objects;
create policy "Public delete gift-media" on storage.objects
  for delete using (bucket_id = 'gift-media');
