import Link from "next/link";
import { redirect } from "next/navigation";
import { formatDateRange, roleLabel } from "@repo/shared";
import { createClient } from "@/lib/supabase/server";
import { JoinForm } from "./join-form";
import { AppHeader } from "./app-header";

export default async function HomePage() {
  const supabase = await createClient();

  // getClaims() verifies the token (the proxy also redirects signed-out users).
  const { data: auth } = await supabase.auth.getClaims();
  const claims = auth?.claims;
  if (!claims) redirect("/app/sign-in");

  const userId = claims.sub;
  const isGuest = claims.is_anonymous === true;

  const [profile, memberships] = await Promise.all([
    supabase.from("profiles").select("display_name").eq("id", userId).single(),
    supabase
      .from("tournament_members")
      .select("role, tournament:tournaments!inner(id, name, start_date, end_date, location, join_code)")
      .eq("user_id", userId)
      .order("created_at", { ascending: false }),
  ]);

  const displayName = profile.data?.display_name ?? null;
  const tournaments = memberships.data ?? [];
  const loadError = profile.error ?? memberships.error;

  return (
    <>
      <AppHeader isGuest={isGuest} current="trips" />
      <main className="app-main">
        {/* Header like the trip page: invitation label, large serif greeting, the main action on the right. */}
        <div className="home-top">
          <div className="stack">
            <p className="label">
              <span>{displayName && !isGuest ? "Welcome back" : "The Annual"}</span>
            </p>
            <h1 className="trip-name">{displayName ? `Hi, ${displayName}` : "Welcome"}</h1>
            <p className="muted">{isGuest ? "Signed in as a guest" : claims.email}</p>
          </div>
          {!isGuest && (
            <Link href="/app/tournaments/new" className="button home-create">
              Create a trip
            </Link>
          )}
        </div>
        {loadError && <p className="error" role="alert">Couldn&apos;t load your data: {loadError.message}</p>}

        {isGuest && (
          <div className="card">
            <span className="card-title">Keep your trips</span>
            <span className="card-meta">
              Guest access only works in this browser. Create an account to log in anywhere and keep your spot on the roster.
            </span>
            <Link href="/app/create-account" className="button secondary align-self-start">
              Create an account
            </Link>
          </div>
        )}

        <section aria-labelledby="trips-title" className="stack">
          <h2 id="trips-title" className="heading-row">
            Your trips {tournaments.length > 0 && <span className="count">{tournaments.length}</span>}
          </h2>
          {tournaments.length === 0 ? (
            <p className="muted">
              {isGuest
                ? "You're not on any trips yet. Ask your organizer for the join code."
                : "You're not on any trips yet. Start one, or join with your organizer's join code."}
            </p>
          ) : (
            // A ruled register of trips, like the roster: one full-width row each.
            <ul className="trip-list">
              {tournaments.map(({ role, tournament }) => {
                const dates = formatDateRange(tournament.start_date, tournament.end_date);
                return (
                  <li key={tournament.id}>
                    {/* Named by the trip; role, dates, place and code are read after it as the description. */}
                    <Link
                      href={`/app/tournaments/${tournament.id}`}
                      className="trip-row"
                      aria-labelledby={`trip-${tournament.id}-name`}
                      aria-describedby={`trip-${tournament.id}-role trip-${tournament.id}-when trip-${tournament.id}-code`}
                    >
                      <span className="trip-row-main">
                        <span id={`trip-${tournament.id}-name`} className="trip-row-name">
                          {tournament.name}
                        </span>
                        <span id={`trip-${tournament.id}-role`} className="role-caps">
                          {roleLabel(role)}
                        </span>
                      </span>
                      <span id={`trip-${tournament.id}-when`} className="trip-row-when">
                        {dates ? <span className="mono">{dates}</span> : <span className="status-italic">Dates to come</span>}
                        {tournament.location && <span className="muted">{tournament.location}</span>}
                      </span>
                      <span id={`trip-${tournament.id}-code`} className="trip-row-code">
                        {role !== "participant" && (
                          <>
                            <span className="status-italic">Join code</span>{" "}
                            <span className="mono" aria-hidden="true">
                              {tournament.join_code}
                            </span>
                            <span className="visually-hidden">{tournament.join_code.split("").join(" ")}</span>
                          </>
                        )}
                      </span>
                      <span className="trip-row-go" aria-hidden="true">
                        ›
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Join by code: a slim ruled section, not a heavy box. */}
        <section className="join-strip" aria-labelledby="join-title">
          <div className="stack">
            <h2 id="join-title">Join a trip</h2>
            <p className="muted">Got a join code from your organizer? Enter it to join their trip.</p>
          </div>
          <div className="join-strip-form">
            <JoinForm userId={userId} needsName={!displayName} />
          </div>
        </section>
      </main>
    </>
  );
}
