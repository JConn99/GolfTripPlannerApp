-- Core schema: profiles, tournaments, teams, tournament members, join codes.
--
-- Guests are Supabase anonymous users (role `authenticated`, JWT claim
-- is_anonymous = true). Converting a guest with linkIdentity()/updateUser()
-- keeps the same auth.users id, so their data carries over with no migration.
-- "Guest" is therefore an account state, not a tournament role.

-- ---------------------------------------------------------------------------
-- Private schema for helpers (not exposed through the Data API)
-- ---------------------------------------------------------------------------
create schema if not exists private;
grant usage on schema private to authenticated;

create type public.tournament_role as enum ('organizer', 'admin', 'participant');

-- ---------------------------------------------------------------------------
-- Generic helpers
-- ---------------------------------------------------------------------------
create function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- 6 chars from an unambiguous alphabet (no 0/O, 1/I/L): ~1 billion codes.
create function private.generate_join_code()
returns text
language sql
volatile
set search_path = ''
as $$
  select string_agg(
    substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789', 1 + floor(random() * 31)::int, 1),
    ''
  )
  from generate_series(1, 6);
$$;

-- ---------------------------------------------------------------------------
-- profiles: one per auth user, created automatically on sign-up
-- ---------------------------------------------------------------------------
create table public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  display_name text check (char_length(display_name) <= 80),
  avatar_url   text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function private.set_updated_at();

create function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    new.raw_user_meta_data ->> 'avatar_url'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- ---------------------------------------------------------------------------
-- tournaments: only a name is required; everything else can be filled in later
-- ---------------------------------------------------------------------------
create table public.tournaments (
  id          uuid primary key default gen_random_uuid(),
  name        text not null default 'Untitled tournament'
                check (char_length(name) between 1 and 120),
  description text,
  location    text,
  start_date  date,
  end_date    date,
  join_code   text not null unique default private.generate_join_code(),
  created_by  uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint tournaments_dates_ordered
    check (end_date is null or start_date is null or end_date >= start_date)
);

create index tournaments_created_by_idx on public.tournaments (created_by);

create trigger tournaments_set_updated_at
  before update on public.tournaments
  for each row execute function private.set_updated_at();

-- created_by records who the Organizer is; it never changes.
create function private.protect_tournament_created_by()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.created_by is distinct from old.created_by
     and current_user in ('authenticated', 'anon') then
    raise exception 'created_by cannot be changed';
  end if;
  return new;
end;
$$;

create trigger tournaments_protect_created_by
  before update on public.tournaments
  for each row execute function private.protect_tournament_created_by();

-- ---------------------------------------------------------------------------
-- teams: Ryder Cup sides (normally two) within a tournament
-- ---------------------------------------------------------------------------
create table public.teams (
  id            uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments (id) on delete cascade,
  name          text not null check (char_length(name) between 1 and 60),
  color         text,
  sort_order    smallint not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (tournament_id, name),
  unique (id, tournament_id) -- target for the same-tournament FK below
);

create trigger teams_set_updated_at
  before update on public.teams
  for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------------------
-- tournament_members: a person's role, team and handicap in one tournament.
-- user_id is null for roster placeholders an admin adds before the person
-- has an account; they are linked when that person joins/claims the spot.
-- ---------------------------------------------------------------------------
create table public.tournament_members (
  id            uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments (id) on delete cascade,
  user_id       uuid references public.profiles (id) on delete set null,
  display_name  text not null check (char_length(display_name) between 1 and 80),
  role          public.tournament_role not null default 'participant',
  team_id       uuid,
  is_captain    boolean not null default false,
  handicap      numeric(4, 1) check (handicap between -10 and 54),
  joined_at     timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (tournament_id, user_id),
  -- a member's team must belong to the same tournament
  foreign key (team_id, tournament_id)
    references public.teams (id, tournament_id) on delete set null (team_id)
);

create unique index tournament_members_one_organizer
  on public.tournament_members (tournament_id) where role = 'organizer';
create index tournament_members_user_id_idx on public.tournament_members (user_id);
create index tournament_members_team_id_idx on public.tournament_members (team_id);

create trigger tournament_members_set_updated_at
  before update on public.tournament_members
  for each row execute function private.set_updated_at();

-- The Organizer role is fixed, and only trusted server code (security definer
-- functions such as join_tournament) may link a member row to a user account.
create function private.protect_tournament_members()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('authenticated', 'anon') then
    if tg_op = 'INSERT' then
      if new.role = 'organizer' then
        raise exception 'The organizer is set when the tournament is created';
      end if;
      if new.user_id is not null then
        raise exception 'Members join with a join code; admins can only add roster placeholders';
      end if;
    elsif tg_op = 'UPDATE' then
      if (old.role = 'organizer') <> (new.role = 'organizer') then
        raise exception 'The organizer role cannot be assigned or removed';
      end if;
      if new.user_id is distinct from old.user_id then
        raise exception 'user_id cannot be changed directly';
      end if;
      if new.tournament_id <> old.tournament_id then
        raise exception 'tournament_id cannot be changed';
      end if;
    end if;
  end if;
  return new;
end;
$$;

create trigger tournament_members_protect
  before insert or update on public.tournament_members
  for each row execute function private.protect_tournament_members();

-- Creating a tournament makes the creator its Organizer.
create function private.handle_new_tournament()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.created_by is not null then
    insert into public.tournament_members
      (tournament_id, user_id, display_name, role, joined_at)
    select new.id, p.id, coalesce(nullif(trim(p.display_name), ''), 'Organizer'), 'organizer', now()
    from public.profiles p
    where p.id = new.created_by;
  end if;
  return new;
end;
$$;

create trigger on_tournament_created
  after insert on public.tournaments
  for each row execute function private.handle_new_tournament();

-- ---------------------------------------------------------------------------
-- RLS helpers (security definer so policies don't recurse into members' RLS)
-- ---------------------------------------------------------------------------
create function private.is_tournament_member(p_tournament_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.tournament_members
    where tournament_id = p_tournament_id
      and user_id = (select auth.uid())
  );
$$;

create function private.is_tournament_admin(p_tournament_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.tournament_members
    where tournament_id = p_tournament_id
      and user_id = (select auth.uid())
      and role in ('organizer', 'admin')
  );
$$;

create function private.shares_tournament_with(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.tournament_members me
    join public.tournament_members them on them.tournament_id = me.tournament_id
    where me.user_id = (select auth.uid())
      and them.user_id = p_user_id
  );
$$;

revoke execute on all functions in schema private from public;
grant execute on function
  private.generate_join_code(),
  private.is_tournament_member(uuid),
  private.is_tournament_admin(uuid),
  private.shares_tournament_with(uuid)
to authenticated;

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------
alter table public.profiles           enable row level security;
alter table public.tournaments        enable row level security;
alter table public.teams              enable row level security;
alter table public.tournament_members enable row level security;

-- profiles: see yourself and anyone you share a tournament with; edit yourself
create policy "Read own or fellow members' profiles" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or private.shares_tournament_with(id));

create policy "Update own profile" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- tournaments
create policy "Members read their tournaments" on public.tournaments
  for select to authenticated
  using (private.is_tournament_member(id) or created_by = (select auth.uid()));

create policy "Signed-in non-guests create tournaments" on public.tournaments
  for insert to authenticated
  with check (
    created_by = (select auth.uid())
    and (select (auth.jwt() ->> 'is_anonymous')::boolean) is not true
  );

create policy "Admins update tournaments" on public.tournaments
  for update to authenticated
  using (private.is_tournament_admin(id))
  with check (private.is_tournament_admin(id));

create policy "Organizer deletes tournament" on public.tournaments
  for delete to authenticated
  using (created_by = (select auth.uid()));

-- teams
create policy "Members read teams" on public.teams
  for select to authenticated
  using (private.is_tournament_member(tournament_id));

create policy "Admins create teams" on public.teams
  for insert to authenticated
  with check (private.is_tournament_admin(tournament_id));

create policy "Admins update teams" on public.teams
  for update to authenticated
  using (private.is_tournament_admin(tournament_id))
  with check (private.is_tournament_admin(tournament_id));

create policy "Admins delete teams" on public.teams
  for delete to authenticated
  using (private.is_tournament_admin(tournament_id));

-- tournament_members
create policy "Members read fellow members" on public.tournament_members
  for select to authenticated
  using (private.is_tournament_member(tournament_id));

create policy "Admins add roster placeholders" on public.tournament_members
  for insert to authenticated
  with check (private.is_tournament_admin(tournament_id));

create policy "Admins update members" on public.tournament_members
  for update to authenticated
  using (private.is_tournament_admin(tournament_id))
  with check (private.is_tournament_admin(tournament_id));

-- Admins remove members; anyone can leave. Nobody removes the Organizer
-- (the row goes only when the tournament is deleted).
create policy "Admins remove members, members leave" on public.tournament_members
  for delete to authenticated
  using (
    role <> 'organizer'
    and (private.is_tournament_admin(tournament_id) or user_id = (select auth.uid()))
  );

-- ---------------------------------------------------------------------------
-- RPC: join a tournament with its join code (works for guests too)
-- ---------------------------------------------------------------------------
create function public.join_tournament(p_join_code text, p_display_name text default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id       uuid := auth.uid();
  v_tournament_id uuid;
  v_display_name  text;
begin
  if v_user_id is null then
    raise exception 'You must be signed in to join a tournament' using errcode = '28000';
  end if;

  select id into v_tournament_id
  from public.tournaments
  where join_code = upper(trim(p_join_code));

  if v_tournament_id is null then
    raise exception 'Invalid join code' using errcode = 'P0002';
  end if;

  select coalesce(nullif(trim(p_display_name), ''), nullif(trim(p.display_name), ''))
  into v_display_name
  from public.profiles p
  where p.id = v_user_id;

  insert into public.tournament_members (tournament_id, user_id, display_name, joined_at)
  values (v_tournament_id, v_user_id, coalesce(v_display_name, 'Guest'), now())
  on conflict (tournament_id, user_id) do nothing;

  return v_tournament_id;
end;
$$;

revoke execute on function public.join_tournament(text, text) from public, anon;
grant execute on function public.join_tournament(text, text) to authenticated;
