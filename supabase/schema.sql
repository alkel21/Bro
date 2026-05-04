-- =============================================================================
-- KeyAuth SaaS — Supabase schema
-- Run this once in the Supabase SQL editor to create the tables, RPCs and RLS
-- the mobile app expects.
-- =============================================================================

-- ----- Tables --------------------------------------------------------------

create table if not exists public.app_stats (
  id          uuid primary key default gen_random_uuid(),
  metric      text unique not null,
  value       bigint not null default 0,
  updated_at  timestamptz not null default now()
);

create table if not exists public.activity (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid,
  username    text,
  type        text not null check (type in ('login','logout','login_fail','api_call','admin_action','register')),
  message     text not null,
  created_at  timestamptz not null default now()
);

create index if not exists activity_created_at_idx
  on public.activity (created_at desc);

create table if not exists public.users (
  id          uuid primary key default gen_random_uuid(),
  username    text unique not null,
  role        text not null default 'user' check (role in ('user','admin')),
  status      text not null default 'active' check (status in ('active','banned')),
  last_seen   timestamptz,
  created_at  timestamptz not null default now()
);

-- ----- RPC: atomic counter increment --------------------------------------

create or replace function public.increment_stat(p_metric text, p_by int)
returns void
language plpgsql
as $$
begin
  insert into public.app_stats (metric, value, updated_at)
  values (p_metric, p_by, now())
  on conflict (metric)
  do update set value = public.app_stats.value + excluded.value,
                updated_at = now();
end;
$$;

-- ----- RLS -----------------------------------------------------------------

alter table public.app_stats enable row level security;
alter table public.activity  enable row level security;
alter table public.users     enable row level security;

-- Read-only public access; tighten this for production!
drop policy if exists "anon read app_stats" on public.app_stats;
create policy "anon read app_stats" on public.app_stats
  for select using (true);

drop policy if exists "anon read activity" on public.activity;
create policy "anon read activity" on public.activity
  for select using (true);

drop policy if exists "anon insert activity" on public.activity;
create policy "anon insert activity" on public.activity
  for insert with check (true);

drop policy if exists "anon read users" on public.users;
create policy "anon read users" on public.users
  for select using (true);

-- Realtime: enable for the three tables (Supabase Studio → Database → Replication)
-- ALTER PUBLICATION supabase_realtime ADD TABLE public.app_stats, public.activity, public.users;

-- ----- Seed data -----------------------------------------------------------

insert into public.app_stats (metric, value)
values
  ('live_users',     142),
  ('logins_success', 8423),
  ('logins_failed',  312),
  ('api_calls',      154882)
on conflict (metric) do nothing;

insert into public.users (username, role, status)
values
  ('demo_user',  'user',  'active'),
  ('demo_admin', 'admin', 'active'),
  ('spammer42',  'user',  'banned')
on conflict (username) do nothing;
