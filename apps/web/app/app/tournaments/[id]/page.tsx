import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { isUuid } from "@repo/shared";
import { createClient } from "@/lib/supabase/server";
import { AppHeader } from "../../app-header";
import { Roster } from "./roster";
import { Teams } from "./teams";
import { TripTabs } from "./trip-tabs";
import { CopyCodeButton, Details, LeaveOrDelete } from "./tournament-client";

export default async function TournamentPage(props: PageProps<"/app/tournaments/[id]">) {
  const { id } = await props.params;
  if (!isUuid(id)) notFound();

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const claims = auth?.claims;
  if (!claims) redirect("/app/sign-in");
  const userId = claims.sub;

  // RLS only returns tournaments the user belongs to, so a missing row means
  // "doesn't exist or not yours"; both get the same not-found page.
  const [tournamentResult, membersResult, teamsResult] = await Promise.all([
    supabase.from("tournaments").select("*").eq("id", id).maybeSingle(),
    supabase
      .from("tournament_members")
      .select("id, user_id, display_name, role, handicap, team_id, is_captain, team:teams(name)")
      .eq("tournament_id", id)
      .order("display_name"),
    supabase.from("teams").select("id, name, color").eq("tournament_id", id).order("sort_order").order("name"),
  ]);

  const tournament = tournamentResult.data;
  if (!tournament) {
    if (tournamentResult.error) throw new Error(tournamentResult.error.message);
    notFound();
  }

  const members = membersResult.data ?? [];
  const teams = teamsResult.data ?? [];
  // No account ids in the browser: just "is this you" and "have they joined".
  const roster = members.map((m) => ({
    id: m.id,
    display_name: m.display_name,
    role: m.role,
    handicap: m.handicap,
    teamId: m.team_id,
    teamName: m.team?.name ?? null,
    isCaptain: m.is_captain,
    isSelf: m.user_id === userId,
    hasJoined: m.user_id !== null,
  }));
  const me = members.find((m) => m.user_id === userId);
  const isOrganizer = me?.role === "organizer";
  const canManage = me?.role === "organizer" || me?.role === "admin";

  return (
    <>
      <AppHeader isGuest={claims.is_anonymous === true} />
      <main className="app-main">
        <Link href="/app" className="back-link">
          ← Your trips
        </Link>

        {/* Pass only display fields to the browser: the join code goes to Organizer/Admins only. */}
        <Details
          tournament={{
            id: tournament.id,
            name: tournament.name,
            description: tournament.description,
            location: tournament.location,
            start_date: tournament.start_date,
            end_date: tournament.end_date,
          }}
          canEdit={canManage}
          viewerRole={me?.role ?? null}
        >
          {canManage && (
            // The join code as a ticket stub between fine rules (Organizer/Admins only).
            <div className="code-strip">
              <span>
                <span className="code-label">Join code</span>
                <span className="code-value" aria-hidden="true">
                  {tournament.join_code}
                </span>
                {/* Spelled out so screen readers don't try to say it as a word. */}
                <span className="visually-hidden">{tournament.join_code.split("").join(" ")}</span>
              </span>
              <CopyCodeButton code={tournament.join_code} />
            </div>
          )}
        </Details>

        <TripTabs tripId={tournament.id} current="overview" />

        {membersResult.error ? (
          <p className="error" role="alert">
            Couldn&apos;t load the roster. Refresh to try again.
          </p>
        ) : (
          // Laptop: roster (the main column) on the left, teams on the right. Phone: teams, then roster.
          <div className="trip-grid">
            <section className="trip-teams stack" aria-labelledby="teams-title">
              <Teams tournamentId={tournament.id} teams={teams} members={roster} canManage={canManage} />
            </section>
            <section className="trip-roster stack" aria-labelledby="roster-title">
              <Roster tournamentId={tournament.id} teams={teams} members={roster} canManage={canManage} />
            </section>
          </div>
        )}

        {me && (
          // A quiet footer action under a fine rule, not floating between the columns.
          <div className="trip-footer">
            <LeaveOrDelete
              tournamentId={tournament.id}
              tournamentName={tournament.name}
              memberId={me.id}
              isOrganizer={isOrganizer}
            />
          </div>
        )}
      </main>
    </>
  );
}
