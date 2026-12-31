import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { isUuid, roleLabel } from "@repo/shared";
import { createClient } from "@/lib/supabase/server";
import { CopyCodeButton, Details, LeaveOrDelete } from "./tournament-client";

export default async function TournamentPage(props: PageProps<"/tournaments/[id]">) {
  const { id } = await props.params;
  if (!isUuid(id)) notFound();

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const claims = auth?.claims;
  if (!claims) redirect("/sign-in");
  const userId = claims.sub;

  // RLS only returns tournaments the user belongs to, so a missing row means
  // "doesn't exist or not yours"; both get the same not-found page.
  const [tournamentResult, membersResult] = await Promise.all([
    supabase.from("tournaments").select("*").eq("id", id).maybeSingle(),
    supabase
      .from("tournament_members")
      .select("id, user_id, display_name, role, team:teams(name)")
      .eq("tournament_id", id)
      .order("display_name"),
  ]);

  const tournament = tournamentResult.data;
  if (!tournament) {
    if (tournamentResult.error) throw new Error(tournamentResult.error.message);
    notFound();
  }

  const members = membersResult.data ?? [];
  const me = members.find((m) => m.user_id === userId);
  const isOrganizer = me?.role === "organizer";
  const canManage = me?.role === "organizer" || me?.role === "admin";
  const order = { organizer: 0, admin: 1, participant: 2 } as const;
  const roster = [...members].sort((a, b) => order[a.role] - order[b.role]);

  return (
    <main className="page">
      <div className="panel">
        <Link href="/" className="back-link">
          ← Your tournaments
        </Link>

        <Details tournament={tournament} canEdit={canManage} />

        {canManage && (
          <div className="card">
            <span className="card-meta">Join code</span>
            <span className="join-code">{tournament.join_code}</span>
            <span className="card-meta">Share it with the group so they can join.</span>
            <CopyCodeButton code={tournament.join_code} />
          </div>
        )}

        <h2>
          Roster <span className="muted">· {roster.length}</span>
        </h2>
        {membersResult.error ? (
          <p className="error" role="alert">
            Couldn&apos;t load the roster. Refresh to try again.
          </p>
        ) : (
          <ul className="list">
            {roster.map((m) => (
              <li key={m.id} className="list-item">
                <span>
                  {m.display_name}
                  {m.user_id === userId && <span className="muted"> (you)</span>}
                </span>
                <span className="card-meta">
                  {[
                    m.role !== "participant" ? roleLabel(m.role) : null,
                    m.team?.name ?? null,
                    m.user_id === null ? "Hasn't joined yet" : null,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </li>
            ))}
          </ul>
        )}

        <div className="spacer" />
        {me && (
          <LeaveOrDelete
            tournamentId={tournament.id}
            tournamentName={tournament.name}
            memberId={me.id}
            isOrganizer={isOrganizer}
          />
        )}
      </div>
    </main>
  );
}
