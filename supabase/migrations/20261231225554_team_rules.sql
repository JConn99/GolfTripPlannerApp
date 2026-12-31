-- Team rules: one captain per team, captains must be on a team, team colors
-- are hex codes, and a sensible cap on teams per tournament.

-- A member without a team can't be captain. Runs before the check below, and
-- also when a team is deleted (ON DELETE SET NULL updates its members).
create function private.clear_captain_without_team()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.team_id is null then
    new.is_captain := false;
  end if;
  return new;
end;
$$;

create trigger tournament_members_clear_captain
  before insert or update on public.tournament_members
  for each row execute function private.clear_captain_without_team();

alter table public.tournament_members
  add constraint tournament_members_captain_needs_team
    check (not is_captain or team_id is not null);

create unique index tournament_members_one_captain_per_team
  on public.tournament_members (team_id) where is_captain;

alter table public.teams
  add constraint teams_color_format check (color is null or color ~ '^#[0-9A-Fa-f]{6}$');

-- At most 8 teams per tournament (Ryder Cup-style events use 2).
create function private.limit_teams_per_tournament()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select count(*) from public.teams where tournament_id = new.tournament_id) >= 8 then
    raise exception 'A tournament can have at most 8 teams' using errcode = 'P0004';
  end if;
  return new;
end;
$$;

create trigger teams_limit_per_tournament
  before insert on public.teams
  for each row execute function private.limit_teams_per_tournament();

revoke execute on function private.clear_captain_without_team() from public;
revoke execute on function private.limit_teams_per_tournament() from public;
