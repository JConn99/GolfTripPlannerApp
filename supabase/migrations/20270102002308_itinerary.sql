-- Itinerary: the trip's schedule of tee times, dinners, travel and other events.
-- Times are local wall-clock times at the trip (no time zone), so they never shift with a phone's time zone.
-- Members read; the Organizer and Admins write. Tee times can carry optional player groups.

create type public.itinerary_kind as enum ('tee_time', 'dinner', 'travel', 'event');

create table public.itinerary_items (
  id            uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments (id) on delete cascade,
  kind          public.itinerary_kind not null default 'event',
  -- The course, restaurant, flight or event name.
  title         text not null check (char_length(title) between 1 and 120),
  day           date not null,
  start_time    time,          -- null = time to be decided / all day
  end_time      time,
  location      text check (location is null or char_length(location) <= 200),
  notes         text check (notes is null or char_length(notes) <= 2000),
  created_by    uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint itinerary_items_end_after_start
    check (end_time is null or start_time is null or end_time >= start_time)
);

create index itinerary_items_trip_schedule on public.itinerary_items (tournament_id, day, start_time);

create trigger itinerary_items_set_updated_at
  before update on public.itinerary_items
  for each row execute function private.set_updated_at();

-- An item can't move to another trip.
create function private.protect_itinerary_item()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.tournament_id <> old.tournament_id then
    raise exception 'tournament_id cannot be changed';
  end if;
  return new;
end;
$$;

create trigger itinerary_items_protect
  before update on public.itinerary_items
  for each row execute function private.protect_itinerary_item();

-- Tee time groups (who plays with whom). Optional: a tee time can have none until the day.
create table public.tee_time_players (
  item_id   uuid not null references public.itinerary_items (id) on delete cascade,
  member_id uuid not null references public.tournament_members (id) on delete cascade,
  group_no  smallint not null check (group_no between 1 and 50),
  primary key (item_id, member_id)
);

create index tee_time_players_member on public.tee_time_players (member_id);

-- A player in a tee group must be on the same trip, and only tee times have groups.
create function private.check_tee_time_player()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_item_trip uuid;
  v_kind      public.itinerary_kind;
begin
  select tournament_id, kind into v_item_trip, v_kind from public.itinerary_items where id = new.item_id;
  if v_kind is distinct from 'tee_time' then
    raise exception 'Only tee times have groups' using errcode = 'check_violation';
  end if;
  if not exists (
    select 1 from public.tournament_members where id = new.member_id and tournament_id = v_item_trip
  ) then
    raise exception 'That player is not on this trip' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger tee_time_players_check
  before insert or update on public.tee_time_players
  for each row execute function private.check_tee_time_player();

-- If a tee time becomes another kind of event, its groups go.
create function private.clear_groups_when_not_tee_time()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.kind <> 'tee_time' and old.kind = 'tee_time' then
    delete from public.tee_time_players where item_id = new.id;
  end if;
  return new;
end;
$$;

create trigger itinerary_items_clear_groups
  after update of kind on public.itinerary_items
  for each row execute function private.clear_groups_when_not_tee_time();

revoke execute on function private.protect_itinerary_item() from public;
revoke execute on function private.check_tee_time_player() from public;
revoke execute on function private.clear_groups_when_not_tee_time() from public;

-- Row level security
alter table public.itinerary_items  enable row level security;
alter table public.tee_time_players enable row level security;

create policy "Members read the itinerary" on public.itinerary_items
  for select to authenticated
  using (private.is_tournament_member(tournament_id));

create policy "Admins add itinerary items" on public.itinerary_items
  for insert to authenticated
  with check (private.is_tournament_admin(tournament_id));

create policy "Admins edit itinerary items" on public.itinerary_items
  for update to authenticated
  using (private.is_tournament_admin(tournament_id))
  with check (private.is_tournament_admin(tournament_id));

create policy "Admins delete itinerary items" on public.itinerary_items
  for delete to authenticated
  using (private.is_tournament_admin(tournament_id));

create policy "Members read tee groups" on public.tee_time_players
  for select to authenticated
  using (exists (
    select 1 from public.itinerary_items i
    where i.id = item_id and private.is_tournament_member(i.tournament_id)
  ));

create policy "Admins add tee groups" on public.tee_time_players
  for insert to authenticated
  with check (exists (
    select 1 from public.itinerary_items i
    where i.id = item_id and private.is_tournament_admin(i.tournament_id)
  ));

create policy "Admins edit tee groups" on public.tee_time_players
  for update to authenticated
  using (exists (
    select 1 from public.itinerary_items i
    where i.id = item_id and private.is_tournament_admin(i.tournament_id)
  ))
  with check (exists (
    select 1 from public.itinerary_items i
    where i.id = item_id and private.is_tournament_admin(i.tournament_id)
  ));

create policy "Admins remove tee groups" on public.tee_time_players
  for delete to authenticated
  using (exists (
    select 1 from public.itinerary_items i
    where i.id = item_id and private.is_tournament_admin(i.tournament_id)
  ));

-- Replace a tee time's groups in one step (so a failed save never leaves half the groups).
-- p_groups: a JSON array of arrays of roster member ids, e.g. [["id1","id2"],["id3"]]; [] clears them.
-- Runs as the caller, so the policies above decide who may do it.
create function public.set_tee_time_groups(p_item_id uuid, p_groups jsonb)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if jsonb_typeof(p_groups) is distinct from 'array' then
    raise exception 'Groups must be a list' using errcode = 'invalid_parameter_value';
  end if;
  if not exists (select 1 from public.itinerary_items where id = p_item_id) then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  delete from public.tee_time_players where item_id = p_item_id;
  insert into public.tee_time_players (item_id, member_id, group_no)
  select p_item_id, (m.value #>> '{}')::uuid, g.ordinality::smallint
  from jsonb_array_elements(p_groups) with ordinality as g(value, ordinality),
       jsonb_array_elements(g.value) as m(value);
end;
$$;

revoke execute on function public.set_tee_time_groups(uuid, jsonb) from public, anon;
grant execute on function public.set_tee_time_groups(uuid, jsonb) to authenticated;
