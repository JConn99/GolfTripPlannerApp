-- Only participant rows can be claimed. Without this, an Admin or Organizer
-- row whose account was deleted (user_id goes null via ON DELETE SET NULL)
-- would appear as an open spot, and whoever claimed it would inherit the role.

-- 1. Open spots: participants only.
create or replace function public.tournament_open_spots(p_join_code text)
returns table (member_id uuid, display_name text)
language sql
stable
security definer
set search_path = ''
as $$
  select m.id, m.display_name
  from public.tournament_members m
  join public.tournaments t on t.id = m.tournament_id
  where t.join_code = upper(trim(p_join_code))
    and m.user_id is null
    and m.role = 'participant'
  order by m.display_name;
$$;

-- 2. Claim: participants only.
create or replace function public.join_tournament(
  p_join_code    text,
  p_display_name text default null,
  p_member_id    uuid default null
)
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

  -- Already a member: nothing to do (and never claim a second spot).
  if exists (
    select 1 from public.tournament_members
    where tournament_id = v_tournament_id and user_id = v_user_id
  ) then
    return v_tournament_id;
  end if;

  if p_member_id is not null then
    -- "user_id is null" makes concurrent claims safe; "role = participant"
    -- keeps Admin/Organizer rows unclaimable.
    update public.tournament_members
    set user_id = v_user_id, joined_at = now()
    where id = p_member_id
      and tournament_id = v_tournament_id
      and user_id is null
      and role = 'participant';

    if not found then
      raise exception 'That roster spot is no longer available' using errcode = 'P0003';
    end if;
    return v_tournament_id;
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

-- 3. Rows without an account can't be Admins, and an Admin whose account is
--    deleted drops back to participant. The demotion runs for every role
--    because the ON DELETE SET NULL cascade runs as the table owner.
create or replace function private.protect_tournament_members()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE'
     and old.user_id is not null and new.user_id is null
     and new.role = 'admin' then
    new.role := 'participant';
  end if;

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
    if new.user_id is null and new.role = 'admin' then
      raise exception 'Only joined members can be Admins';
    end if;
  end if;
  return new;
end;
$$;

-- 4. Existing data: no Admin rows without an account.
update public.tournament_members set role = 'participant'
where user_id is null and role = 'admin';
