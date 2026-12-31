-- Claiming roster placeholders. An organizer can add "Mike" before Mike has an
-- account; when Mike joins with the join code he picks his name from the open
-- spots, and his account is linked to that row (keeping handicap, team and
-- captain flag). Admins can unlink a wrong pick.

-- ---------------------------------------------------------------------------
-- Open spots for a join code: shown on the join screens ("Are you one of
-- these?"). Callable before sign-in like tournament_preview; knowing the join
-- code is already enough to join and see the roster. Returns only names.
-- ---------------------------------------------------------------------------
create function public.tournament_open_spots(p_join_code text)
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
  order by m.display_name;
$$;

revoke execute on function public.tournament_open_spots(text) from public;
grant execute on function public.tournament_open_spots(text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- join_tournament gains p_member_id: claim that open spot instead of adding a
-- new row. Two-argument calls keep working through the defaults.
-- ---------------------------------------------------------------------------
drop function public.join_tournament(text, text);

create function public.join_tournament(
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
    -- "user_id is null" makes concurrent claims safe: the row lock means only
    -- the first claimer matches; the second gets "no longer available".
    update public.tournament_members
    set user_id = v_user_id, joined_at = now()
    where id = p_member_id
      and tournament_id = v_tournament_id
      and user_id is null;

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

revoke execute on function public.join_tournament(text, text, uuid) from public, anon;
grant execute on function public.join_tournament(text, text, uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Undo a wrong pick: an Organizer/Admin turns a claimed spot back into a
-- placeholder. The person drops out of the tournament and can rejoin with the
-- join code and pick the right name. Handicap, team and captain flag stay with
-- the spot; the role resets to participant (Admins need an account).
-- ---------------------------------------------------------------------------
create function public.unlink_member(p_member_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_tournament_id uuid;
  v_role          public.tournament_role;
  v_user_id       uuid;
begin
  select tournament_id, role, user_id
  into v_tournament_id, v_role, v_user_id
  from public.tournament_members
  where id = p_member_id;

  if v_tournament_id is null or not private.is_tournament_admin(v_tournament_id) then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  if v_role = 'organizer' then
    raise exception 'The organizer can''t be unlinked' using errcode = '42501';
  end if;
  if v_user_id = (select auth.uid()) then
    raise exception 'Leave the tournament instead of unlinking yourself' using errcode = '42501';
  end if;
  if v_user_id is null then
    return; -- already a placeholder
  end if;

  update public.tournament_members
  set user_id = null, joined_at = null, role = 'participant'
  where id = p_member_id;
end;
$$;

revoke execute on function public.unlink_member(uuid) from public, anon;
grant execute on function public.unlink_member(uuid) to authenticated;
