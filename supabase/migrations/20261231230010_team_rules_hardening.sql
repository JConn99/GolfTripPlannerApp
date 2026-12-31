-- Make the 8-team cap hold under concurrent inserts (serialise per
-- tournament), and stop a team moving to another tournament.
create or replace function private.limit_teams_per_tournament()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(hashtext(new.tournament_id::text));
  if (select count(*) from public.teams where tournament_id = new.tournament_id) >= 8 then
    raise exception 'A tournament can have at most 8 teams' using errcode = 'P0004';
  end if;
  return new;
end;
$$;

create function private.protect_team_tournament()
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

create trigger teams_protect_tournament
  before update on public.teams
  for each row execute function private.protect_team_tournament();

revoke execute on function private.protect_team_tournament() from public;
