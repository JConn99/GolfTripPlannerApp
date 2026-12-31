-- Look up a tournament by join code before signing in, so the app can show
-- "Join <name>?" and reject bad codes without creating a guest account.
-- Returns only display details; no ids, members or other data.
create function public.tournament_preview(p_join_code text)
returns table (name text, start_date date, end_date date, location text)
language sql
stable
security definer
set search_path = ''
as $$
  select t.name, t.start_date, t.end_date, t.location
  from public.tournaments t
  where t.join_code = upper(trim(p_join_code));
$$;

revoke execute on function public.tournament_preview(text) from public;
grant execute on function public.tournament_preview(text) to anon, authenticated;
