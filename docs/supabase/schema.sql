-- Negm Digital — Supabase schema (free plan). Run once in SQL Editor.
-- Security model: RLS on every table; clients see only their own rows;
-- staff (rows in public.staff) see and reply to everything.
-- NEVER expose the service_role key in the website.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  email text,
  created_at timestamptz not null default now()
);

create table if not exists public.staff (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'support',
  created_at timestamptz not null default now()
);

create table if not exists public.service_requests (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references auth.users (id) on delete cascade,
  reference text not null unique,
  service text not null,
  details text not null check (char_length(details) between 20 and 4000),
  budget text,
  status text not null default 'new'
    check (status in ('new','replied','quoted','in_progress','closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references auth.users (id) on delete cascade,
  request_id uuid references public.service_requests (id) on delete set null,
  sender_role text not null check (sender_role in ('client','team')),
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);

create index if not exists idx_requests_client on public.service_requests (client_id, created_at desc);
create index if not exists idx_messages_client on public.messages (client_id, created_at);

alter table public.profiles enable row level security;
alter table public.staff enable row level security;
alter table public.service_requests enable row level security;
alter table public.messages enable row level security;

revoke all on public.profiles, public.staff, public.service_requests, public.messages from anon;
grant select, insert, update on public.profiles to authenticated;
grant select on public.staff to authenticated;
grant select, insert on public.service_requests to authenticated;
grant select, insert on public.messages to authenticated;
grant update on public.service_requests to authenticated;

create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.staff where user_id = (select auth.uid()));
$$;

-- profiles: own row only (staff may read for support context)
create policy "profiles own read" on public.profiles for select to authenticated
  using ((select auth.uid()) = id or public.is_staff());
create policy "profiles own insert" on public.profiles for insert to authenticated
  with check ((select auth.uid()) = id);
create policy "profiles own update" on public.profiles for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- staff table: only staff can read it; membership is granted from the dashboard/SQL only
create policy "staff read" on public.staff for select to authenticated
  using (public.is_staff());

-- requests: client owns theirs; staff manage all
create policy "requests own read" on public.service_requests for select to authenticated
  using ((select auth.uid()) = client_id or public.is_staff());
create policy "requests own insert" on public.service_requests for insert to authenticated
  with check ((select auth.uid()) = client_id);
create policy "requests staff update" on public.service_requests for update to authenticated
  using (public.is_staff()) with check (public.is_staff());

-- messages: client reads/writes own thread as 'client'; staff reply as 'team'
create policy "messages own read" on public.messages for select to authenticated
  using ((select auth.uid()) = client_id or public.is_staff());
create policy "messages client insert" on public.messages for insert to authenticated
  with check ((select auth.uid()) = client_id and sender_role = 'client');
create policy "messages staff insert" on public.messages for insert to authenticated
  with check (public.is_staff() and sender_role = 'team');

-- auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, email)
  values (new.id, new.raw_user_meta_data ->> 'full_name', new.email)
  on conflict (id) do nothing;
  return new;
end;
$$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- live chat: broadcast message inserts to subscribers (RLS still applies)
alter publication supabase_realtime add table public.messages;

-- To make Ahmed/team staff after they sign up once (replace the email):
-- insert into public.staff (user_id, role)
-- select id, 'admin' from auth.users where email = 'anegm7013@gmail.com'
-- on conflict (user_id) do nothing;
