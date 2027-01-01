-- The 8-team cap raised SQLSTATE P0004 (assert_failure), which PL/pgSQL
-- exception handlers (WHEN OTHERS) can't catch. Use check_violation instead.
-- Same message, so the apps' friendly text is unchanged.
create or replace function private.limit_teams_per_tournament()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(hashtext(new.tournament_id::text));
  if (select count(*) from public.teams where tournament_id = new.tournament_id) >= 8 then
    raise exception 'A tournament can have at most 8 teams' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

revoke execute on function private.limit_teams_per_tournament() from public;
