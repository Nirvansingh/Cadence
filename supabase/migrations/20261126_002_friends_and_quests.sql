-- ==============================================================================
-- Cadence Schema: Friends, Co-op Quests & Cheers
-- Migration: 002_friends_and_quests.sql
-- Description: Creates user_profiles, friendships, friend_quests, and friend_cheers
--              with strict Row Level Security (RLS) and realtime support.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Public User Profiles (for Friend Code lookup & Weekly Standings)
-- ------------------------------------------------------------------------------
create table if not exists public.user_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  friend_code text unique not null,
  display_name text not null default 'Cadence Learner',
  avatar_emoji text not null default '⚡',
  role_title text not null default 'Learner',
  weekly_minutes integer not null default 0,
  weekly_habits integer not null default 0,
  current_streak integer not null default 0,
  cheers_received integer not null default 0,
  last_active_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.user_profiles enable row level security;

create policy "Authenticated users can view profiles for friend lookup and standings"
  on public.user_profiles for select
  to authenticated
  using (true);

create policy "Users can insert their own profile"
  on public.user_profiles for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Users can update their own profile"
  on public.user_profiles for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create trigger tr_user_profiles_updated_at
  before update on public.user_profiles
  for each row execute function public.handle_updated_at();

-- ------------------------------------------------------------------------------
-- 2. Friendships
-- ------------------------------------------------------------------------------
create table if not exists public.friendships (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references auth.users(id) on delete cascade,
  addressee_id uuid not null references auth.users(id) on delete cascade,
  status text not null check (status in ('pending', 'accepted')) default 'accepted',
  created_at timestamptz not null default now(),
  constraint friendships_no_self check (requester_id <> addressee_id),
  constraint friendships_unique_pair unique (requester_id, addressee_id)
);

alter table public.friendships enable row level security;

create policy "Users can view their own friendships"
  on public.friendships for select
  to authenticated
  using (auth.uid() = requester_id or auth.uid() = addressee_id);

create policy "Users can add friendships they initiate"
  on public.friendships for insert
  to authenticated
  with check (auth.uid() = requester_id and requester_id <> addressee_id);

create policy "Users can update their own friendships"
  on public.friendships for update
  to authenticated
  using (auth.uid() = requester_id or auth.uid() = addressee_id);

create policy "Users can remove their own friendships"
  on public.friendships for delete
  to authenticated
  using (auth.uid() = requester_id or auth.uid() = addressee_id);

-- ------------------------------------------------------------------------------
-- 3. Friend & Solo Quests
-- ------------------------------------------------------------------------------
create table if not exists public.friend_quests (
  id text primary key,
  creator_id uuid not null references auth.users(id) on delete cascade,
  partner_id uuid references auth.users(id) on delete set null,
  title text not null,
  description text not null default '',
  target_metric text not null check (target_metric in ('minutes', 'habits')),
  current_progress integer not null default 0,
  target_goal integer not null check (target_goal > 0),
  reward_xp integer not null default 100,
  ends_at timestamptz not null default (now() + interval '7 days'),
  is_completed boolean not null default false,
  is_deleted boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.friend_quests enable row level security;

create policy "Users can view their own or partnered quests"
  on public.friend_quests for select
  to authenticated
  using (auth.uid() = creator_id or auth.uid() = partner_id);

create policy "Users can create quests"
  on public.friend_quests for insert
  to authenticated
  with check (auth.uid() = creator_id);

create policy "Participants can update quest progress"
  on public.friend_quests for update
  to authenticated
  using (auth.uid() = creator_id or auth.uid() = partner_id);

create policy "Creators can delete quests"
  on public.friend_quests for delete
  to authenticated
  using (auth.uid() = creator_id);

create trigger tr_friend_quests_updated_at
  before update on public.friend_quests
  for each row execute function public.handle_updated_at();

-- ------------------------------------------------------------------------------
-- 4. Friend Cheers & Nudges
-- ------------------------------------------------------------------------------
create table if not exists public.friend_cheers (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references auth.users(id) on delete cascade,
  recipient_id uuid not null references auth.users(id) on delete cascade,
  type text not null check (type in ('high_five', 'streak_fire', 'nudge')),
  message text not null,
  created_at timestamptz not null default now(),
  constraint friend_cheers_no_self check (sender_id <> recipient_id)
);

alter table public.friend_cheers enable row level security;

create policy "Users can view cheers sent or received"
  on public.friend_cheers for select
  to authenticated
  using (auth.uid() = sender_id or auth.uid() = recipient_id);

create policy "Users can send cheers to others"
  on public.friend_cheers for insert
  to authenticated
  with check (auth.uid() = sender_id and sender_id <> recipient_id);

-- Automatically increment recipient's cheers_received safely
create or replace function public.handle_new_cheer()
returns trigger as $$
begin
  update public.user_profiles
  set cheers_received = cheers_received + 1
  where user_id = new.recipient_id;
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists tr_increment_cheers_received on public.friend_cheers;
create trigger tr_increment_cheers_received
  after insert on public.friend_cheers
  for each row execute function public.handle_new_cheer();

-- ------------------------------------------------------------------------------
-- 5. Enable Realtime
-- ------------------------------------------------------------------------------
alter publication supabase_realtime add table public.user_profiles;
alter publication supabase_realtime add table public.friendships;
alter publication supabase_realtime add table public.friend_quests;
alter publication supabase_realtime add table public.friend_cheers;
