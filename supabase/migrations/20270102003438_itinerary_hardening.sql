-- Follow-ups from the itinerary security review.

-- 1. created_by is always the person who added the event and can't be changed
--    (same pattern as private.protect_tournament_created_by).
create function private.protect_itinerary_created_by()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('authenticated', 'anon') then
    if tg_op = 'INSERT' then
      new.created_by := auth.uid();
    elsif new.created_by is distinct from old.created_by then
      raise exception 'created_by cannot be changed';
    end if;
  end if;
  return new;
end;
$$;

create trigger itinerary_items_protect_created_by
  before insert or update on public.itinerary_items
  for each row execute function private.protect_itinerary_created_by();

revoke execute on function private.protect_itinerary_created_by() from public;

-- 2. set_tee_time_groups refuses anyone who isn't the Organizer or an Admin of the trip,
--    instead of quietly doing nothing for a participant who sends an empty list.
create or replace function public.set_tee_time_groups(p_item_id uuid, p_groups jsonb)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_trip uuid;
begin
  if jsonb_typeof(p_groups) is distinct from 'array' then
    raise exception 'Groups must be a list' using errcode = 'invalid_parameter_value';
  end if;
  select tournament_id into v_trip from public.itinerary_items where id = p_item_id;
  if v_trip is null or not private.is_tournament_admin(v_trip) then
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
