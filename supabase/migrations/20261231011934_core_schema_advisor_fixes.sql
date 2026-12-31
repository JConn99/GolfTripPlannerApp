-- Fixes from the Supabase advisors after core_schema.

-- Cover the (team_id, tournament_id) foreign key with a matching index.
drop index if exists public.tournament_members_team_id_idx;
create index tournament_members_team_tournament_idx
  on public.tournament_members (team_id, tournament_id);

-- Evaluate auth.jwt() once per statement, not once per row.
drop policy "Signed-in non-guests create tournaments" on public.tournaments;
create policy "Signed-in non-guests create tournaments" on public.tournaments
  for insert to authenticated
  with check (
    created_by = (select auth.uid())
    and ((select auth.jwt()) ->> 'is_anonymous')::boolean is not true
  );
