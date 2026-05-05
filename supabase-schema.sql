-- Rode este SQL no Supabase SQL Editor.
-- O banco começa zerado: este script cria estrutura e políticas, mas não insere eventos/posts.

create extension if not exists pgcrypto;

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  date date not null,
  time time not null,
  place text not null,
  address text not null,
  description text not null,
  visibility text not null default 'public' check (visibility in ('public', 'friends')),
  image_key text not null default 'neon',
  image text not null,
  x integer not null default 50,
  y integer not null default 50,
  created_at timestamptz not null default now()
);

create table if not exists public.rsvps (
  event_id uuid not null references public.events(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (event_id, user_id)
);

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  text text not null,
  created_at timestamptz not null default now()
);

alter table public.events enable row level security;
alter table public.rsvps enable row level security;
alter table public.posts enable row level security;

drop policy if exists "Authenticated users can read events" on public.events;
drop policy if exists "Users can create their events" on public.events;
drop policy if exists "Users can update their events" on public.events;
drop policy if exists "Users can delete their events" on public.events;

create policy "Authenticated users can read events"
on public.events for select
to authenticated
using (true);

create policy "Users can create their events"
on public.events for insert
to authenticated
with check ((select auth.uid()) = user_id);

create policy "Users can update their events"
on public.events for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "Users can delete their events"
on public.events for delete
to authenticated
using ((select auth.uid()) = user_id);

drop policy if exists "Users can read rsvps" on public.rsvps;
drop policy if exists "Users can create their rsvps" on public.rsvps;
drop policy if exists "Users can delete their rsvps" on public.rsvps;

create policy "Users can read rsvps"
on public.rsvps for select
to authenticated
using (true);

create policy "Users can create their rsvps"
on public.rsvps for insert
to authenticated
with check ((select auth.uid()) = user_id);

create policy "Users can delete their rsvps"
on public.rsvps for delete
to authenticated
using ((select auth.uid()) = user_id);

drop policy if exists "Authenticated users can read posts" on public.posts;
drop policy if exists "Users can create their posts" on public.posts;
drop policy if exists "Users can delete their posts" on public.posts;

create policy "Authenticated users can read posts"
on public.posts for select
to authenticated
using (true);

create policy "Users can create their posts"
on public.posts for insert
to authenticated
with check ((select auth.uid()) = user_id);

create policy "Users can delete their posts"
on public.posts for delete
to authenticated
using ((select auth.uid()) = user_id);
