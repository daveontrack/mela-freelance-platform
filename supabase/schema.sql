-- ============================================================================
-- OG ecosystem — Supabase schema
-- Run this in the Supabase SQL editor. Bucket `avatars` is created at the end.
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- profiles
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  -- Application user id. With Clerk as the identity provider this column holds
  -- the Clerk user id (e.g. user_2xxx). Clerk ids cannot be stored in
  -- auth.users (a uuid column managed by Supabase Auth), so profiles does not
  -- FK to auth.users. Every other table still references profiles.uid, so the
  -- application relationship graph and all cascades below are fully intact.
  uid text primary key,
  username text unique default '',
  display_name text default '',
  email text default '',
  avatar text default null,
  phone text default '',
  bio text default '',
  score integer not null default 0,
  hubs text[] not null default '{}',
  followers text[] not null default '{}',
  following text[] not null default '{}',
  follower_count integer not null default 0,
  following_count integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "profiles are readable by all" on public.profiles;
create policy "profiles are readable by all"
  on public.profiles for select using (true);
drop policy if exists "users update their own profile" on public.profiles;
create policy "users update their own profile"
  on public.profiles for update using (auth.uid() = uid);
drop policy if exists "users insert their own profile" on public.profiles;
create policy "users insert their own profile"
  on public.profiles for insert with check (auth.uid() = uid);

-- ----------------------------------------------------------------------------
-- follows
-- ----------------------------------------------------------------------------
create table if not exists public.follows (
  id uuid primary key default gen_random_uuid(),
  follower_id text not null references public.profiles (uid) on delete cascade,
  following_id text not null references public.profiles (uid) on delete cascade,
  created_at timestamptz not null default now(),
  unique (follower_id, following_id)
);

alter table public.follows enable row level security;
drop policy if exists "follows are readable" on public.follows;
create policy "follows are readable" on public.follows for select using (true);
drop policy if exists "members can follow" on public.follows;
create policy "members can follow" on public.follows for insert with check (auth.uid() = follower_id);
drop policy if exists "members can unfollow" on public.follows;
create policy "members can unfollow" on public.follows for delete using (auth.uid() = follower_id);

-- ----------------------------------------------------------------------------
-- waitlists
-- ----------------------------------------------------------------------------
create table if not exists public.waitlists (
  id uuid primary key default gen_random_uuid(),
  user_id text not null references public.profiles (uid) on delete cascade,
  hub text not null check (hub in ('dropshipping', 'freelancing', 'trading')),
  status text not null default 'joined',
  created_at timestamptz not null default now(),
  unique (user_id, hub)
);

alter table public.waitlists enable row level security;
drop policy if exists "waitlists readable by all" on public.waitlists;
create policy "waitlists readable by all" on public.waitlists for select using (true);
drop policy if exists "members join their own waitlist" on public.waitlists;
create policy "members join their own waitlist" on public.waitlists for insert with check (auth.uid() = user_id);
drop policy if exists "members update their own waitlist" on public.waitlists;
create policy "members update their own waitlist" on public.waitlists for update using (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- conversations / messages
-- ----------------------------------------------------------------------------
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  participants text[] not null default '{}',
  last_message text default '',
  last_message_at timestamptz default now(),
  last_sender_id text default null,
  created_at timestamptz not null default now()
);

alter table public.conversations enable row level security;
drop policy if exists "conversation participants can read" on public.conversations;
create policy "conversation participants can read"
  on public.conversations for select using (auth.uid() = any (participants));
drop policy if exists "conversation participants can update" on public.conversations;
create policy "conversation participants can update"
  on public.conversations for update using (auth.uid() = any (participants));

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender_id text not null references public.profiles (uid) on delete cascade,
  content text not null,
  recipients text[] not null default '{}',
  read_at timestamptz default null,
  created_at timestamptz not null default now()
);

alter table public.messages enable row level security;
drop policy if exists "messages readable by participants" on public.messages;
create policy "messages readable by participants"
  on public.messages for select using (
    auth.uid() = sender_id or auth.uid() = any (recipients)
  );
drop policy if exists "participants can send" on public.messages;
create policy "participants can send"
  on public.messages for insert with check (auth.uid() = sender_id);
drop policy if exists "participants can mark read" on public.messages;
create policy "participants can mark read"
  on public.messages for update using (
    auth.uid() = sender_id or auth.uid() = any (recipients)
  );

-- ----------------------------------------------------------------------------
-- freelancer_profiles
-- ----------------------------------------------------------------------------
create table if not exists public.freelancer_profiles (
  uid text primary key references public.profiles (uid) on delete cascade,
  username text default '',
  display_name text default '',
  avatar text default null,
  headline text default '',
  skills text[] not null default '{}',
  hourly_rate numeric not null default 0,
  currency text not null default 'ETB',
  availability text not null default 'available',
  portfolio_links text[] not null default '{}',
  categories text[] not null default '{}',
  onboarding_complete boolean not null default false,
  gig_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.freelancer_profiles enable row level security;
drop policy if exists "freelancer profiles readable by all" on public.freelancer_profiles;
create policy "freelancer profiles readable by all" on public.freelancer_profiles for select using (true);
drop policy if exists "freelancers manage their own profile" on public.freelancer_profiles;
create policy "freelancers manage their own profile"
  on public.freelancer_profiles for all using (auth.uid() = uid) with check (auth.uid() = uid);

-- ----------------------------------------------------------------------------
-- gigs
-- ----------------------------------------------------------------------------
create table if not exists public.gigs (
  id uuid primary key default gen_random_uuid(),
  owner_uid text not null references public.profiles (uid) on delete cascade,
  owner_username text default '',
  owner_display_name text default '',
  owner_avatar text default null,
  title text not null,
  description text default '',
  category text default '',
  skills text[] not null default '{}',
  price_type text not null default 'fixed',
  price numeric not null default 0,
  currency text not null default 'ETB',
  delivery_days integer default null,
  status text not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.gigs enable row level security;
drop policy if exists "gigs readable by all" on public.gigs;
create policy "gigs readable by all" on public.gigs for select using (true);
drop policy if exists "owners create gigs" on public.gigs;
create policy "owners create gigs" on public.gigs for insert with check (auth.uid() = owner_uid);
drop policy if exists "owners update gigs" on public.gigs;
create policy "owners update gigs" on public.gigs for update using (auth.uid() = owner_uid);
drop policy if exists "owners delete gigs" on public.gigs;
create policy "owners delete gigs" on public.gigs for delete using (auth.uid() = owner_uid);

-- ----------------------------------------------------------------------------
-- hub_feed
-- ----------------------------------------------------------------------------
create table if not exists public.hub_feed (
  id uuid primary key default gen_random_uuid(),
  hub text not null default 'freelancing',
  type text not null default 'member_joined',
  actor_uid text references public.profiles (uid) on delete cascade,
  actor_username text default '',
  actor_avatar text default null,
  payload jsonb not null default '{}',
  created_at timestamptz not null default now()
);

alter table public.hub_feed enable row level security;
drop policy if exists "feed readable by all" on public.hub_feed;
create policy "feed readable by all" on public.hub_feed for select using (true);
drop policy if exists "authenticated can post to feed" on public.hub_feed;
create policy "authenticated can post to feed" on public.hub_feed for insert with check (auth.uid() = actor_uid);

-- ----------------------------------------------------------------------------
-- invoices
-- ----------------------------------------------------------------------------
create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  uid text not null references public.profiles (uid) on delete cascade,
  number text not null,
  client_name text not null,
  client_email text default '',
  company_name text default '',
  company_email text default '',
  issue_date text not null,
  due_date text default '',
  items jsonb not null default '[]',
  tax_rate numeric not null default 0,
  discount numeric not null default 0,
  notes text default '',
  payment_instructions text default '',
  currency text not null default 'ETB',
  status text not null default 'draft',
  created_at timestamptz not null default now()
);

alter table public.invoices enable row level security;
drop policy if exists "owners manage invoices" on public.invoices;
create policy "owners manage invoices" on public.invoices for all using (auth.uid() = uid) with check (auth.uid() = uid);

-- ----------------------------------------------------------------------------
-- communities
-- ----------------------------------------------------------------------------
create table if not exists public.communities (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  tagline text default null,
  description text default '',
  icon text default 'sparkles',
  accent text default 'ember',
  member_count integer not null default 0,
  order_index integer not null default 99,
  enabled boolean not null default true,
  emoji text default null,
  pillars jsonb default '[]',
  members integer default 0
);

alter table public.communities enable row level security;
drop policy if exists "communities readable by all" on public.communities;
create policy "communities readable by all" on public.communities for select using (true);
drop policy if exists "admins manage communities" on public.communities;
create policy "admins manage communities" on public.communities for all using (exists (
  select 1 from public.admin_users a where a.email = (select email from public.profiles where uid = auth.uid())
));

insert into public.communities (slug, title, tagline, description, icon, accent, order_index, enabled, emoji, pillars)
values
  ('freelancing', 'The Freelancer Room', 'Where builders price their craft with dignity.', 'A room for independent builders across Ethiopia. Sharpen your craft, price with confidence, and grow a practice that travels with you.', 'briefcase', 'gold', 1, true, '⚡', '[{"title":"Skill Exchange","body":"Trade the craft you know for the craft you''re learning."},{"title":"Rate Transparency","body":"Open conversations about pricing across local and global markets."},{"title":"Client Trust","body":"Reputation that compounds — verified work and honest reviews."}]'),
  ('dropshipping', 'The Merchant Room', 'Source local, sell global, deliver fast.', 'A room for merchants building instant storefronts on local sourcing and fast delivery. Coming to the ecosystem soon.', 'package', 'ember', 2, true, '📦', '[{"title":"Local Sourcing","body":"A catalog of verified local suppliers across the regions."},{"title":"Delivery Partner","body":"One-click fulfilment through trusted delivery networks."},{"title":"Store Builder","body":"Stand up an e-commerce store in minutes, not months."}]'),
  ('trading', 'The Trader Room', 'Discipline, taught daily.', 'A room for price action traders. Daily micro-quizzes, weekly leaderboards, and live ICT sessions. Coming to the ecosystem soon.', 'trending-up', 'ember', 3, true, '📈', '[{"title":"ICT Price Action","body":"Institutional concepts broken into daily, digestible lessons."},{"title":"Micro-Quizzes","body":"Daily questions that lock in the discipline."},{"title":"Leaderboards","body":"Weekly standings that keep the room honest."}]')
on conflict (slug) do nothing;

-- ----------------------------------------------------------------------------
-- community_posts / community_comments
-- ----------------------------------------------------------------------------
create table if not exists public.community_posts (
  id uuid primary key default gen_random_uuid(),
  room_slug text not null,
  uid text not null references public.profiles (uid) on delete cascade,
  author_name text default '',
  author_avatar text default null,
  title text not null,
  content text not null,
  like_count integer not null default 0,
  liked_by text[] not null default '{}',
  comment_count integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.community_posts enable row level security;
drop policy if exists "posts readable by all" on public.community_posts;
create policy "posts readable by all" on public.community_posts for select using (true);
drop policy if exists "members post" on public.community_posts;
create policy "members post" on public.community_posts for insert with check (auth.uid() = uid);
drop policy if exists "members like posts" on public.community_posts;
create policy "members like posts"
  on public.community_posts for update
  using (auth.role() = 'authenticated');

create table if not exists public.community_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts (id) on delete cascade,
  uid text not null references public.profiles (uid) on delete cascade,
  author_name text default '',
  author_avatar text default null,
  content text not null,
  created_at timestamptz not null default now()
);

alter table public.community_comments enable row level security;
drop policy if exists "comments readable by all" on public.community_comments;
create policy "comments readable by all" on public.community_comments for select using (true);
drop policy if exists "members comment" on public.community_comments;
create policy "members comment" on public.community_comments for insert with check (auth.uid() = uid);

-- ----------------------------------------------------------------------------
-- admin_users
-- ----------------------------------------------------------------------------
create table if not exists public.admin_users (
  id uuid primary key default gen_random_uuid(),
  email text unique not null
);

alter table public.admin_users enable row level security;
drop policy if exists "admin emails readable by admins" on public.admin_users;
create policy "admin emails readable by admins" on public.admin_users for select using (exists (
  select 1 from public.admin_users a where a.email = (select email from public.profiles where uid = auth.uid())
));

insert into public.admin_users (email) values ('nathansam3505@gmail.com') on conflict (email) do nothing;

-- ----------------------------------------------------------------------------
-- triggers / functions
-- ----------------------------------------------------------------------------

-- auto-create a profile row when an auth user signs up via Google
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (uid, username, display_name, email, avatar, hubs)
  values (
    new.id,
    coalesce(lower(new.raw_user_meta_data ->> 'nickname'), ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', new.email),
    coalesce(new.email, ''),
    new.raw_user_meta_data ->> 'avatar_url',
    array['freelancing']::text[]
  )
  on conflict (uid) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- join_hub: add hub to profile + record waitlist
-- Only affects the caller's own row (auth.uid() = target_uid).
create or replace function public.join_hub(target_uid text, target_hub text)
returns void
language plpgsql
security definer set search_path = public
as $$
begin
  update public.profiles
    set hubs = array(select distinct unnest(array_append(hubs, target_hub)))
    where uid = target_uid and auth.uid() = target_uid;
end;
$$;

create or replace function public.leave_hub(target_uid text, target_hub text)
returns void
language plpgsql
security definer set search_path = public
as $$
begin
  update public.profiles
    set hubs = array(select unnest(hubs) where unnest <> target_hub)
    where uid = target_uid and auth.uid() = target_uid;
end;
$$;

-- Note: gig_count is recomputed from actual gig rows by the application on
-- create/delete (and when a freelancer profile is upserted), so no counter
-- function is needed and the value can never drift or go negative.

-- ----------------------------------------------------------------------------
-- waitlist_leads (public waitlist signups)
-- ----------------------------------------------------------------------------
create table if not exists public.waitlist_leads (
  email text primary key,
  source text not null default 'web',
  created_at timestamptz not null default now()
);

alter table public.waitlist_leads enable row level security;
drop policy if exists "anyone can join the waitlist" on public.waitlist_leads;
create policy "anyone can join the waitlist"
  on public.waitlist_leads for insert with check (true);
-- Reads/counts are served by the service-role API route (never anon):
-- there is deliberately no select policy on this table.

-- ----------------------------------------------------------------------------
-- storage bucket for avatars
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

drop policy if exists "avatar uploads by anyone authenticated" on storage.objects;
drop policy if exists "avatar uploads by the owner" on storage.objects;
create policy "avatar uploads by the owner"
  on storage.objects for insert
  with check (
    bucket_id = 'avatars'
    and auth.role() = 'authenticated'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
drop policy if exists "avatars publicly readable" on storage.objects;
create policy "avatars publicly readable"
  on storage.objects for select
  using (bucket_id = 'avatars');
