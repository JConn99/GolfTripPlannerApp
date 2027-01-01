import Link from "next/link";
import { redirect } from "next/navigation";
import { roleLabel } from "@repo/shared";
import { createClient } from "@/lib/supabase/server";
import { JoinForm } from "./join-form";
import { SignOutButton } from "./sign-out-button";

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
      .select("role, tournament:tournaments!inner(id, name, start_date, join_code)")
      .eq("user_id", userId)
      .order("created_at", { ascending: false }),
  ]);

  const displayName = profile.data?.display_name ?? null;
  const tournaments = memberships.data ?? [];
  const loadError = profile.error ?? memberships.error;

  return (
    <main className="page">
      <div className="panel">
        <span className="wordmark">The Annual</span>
        <h1>{displayName ? `Hi, ${displayName}` : "Welcome"}</h1>
        <p className="muted">{isGuest ? "Signed in as a guest" : claims.email}</p>
        {loadError && <p className="error" role="alert">Couldn&apos;t load your data: {loadError.message}</p>}

        {isGuest && (
          <div className="card">
            <span className="card-title">Keep your trips</span>
            <span className="card-meta">
              Guest access only works in this browser. Create an account to log in anywhere and keep your spot on the roster.
            </span>
            <Link href="/app/create-account" className="button secondary">
              Create an account
            </Link>
          </div>
        )}

        <h2>Your trips</h2>
        {tournaments.length === 0 ? (
          <p className="muted">
            {isGuest
              ? "You're not on any trips yet. Ask your organizer for the join code."
              : "You're not on any trips yet. Start one, or join with your organizer's join code."}
          </p>
        ) : (
          tournaments.map(({ role, tournament }) => (
            <Link key={tournament.id} href={`/app/tournaments/${tournament.id}`} className="card card-link">
              <span className="card-title">{tournament.name}</span>
              <span className="card-meta">
                {roleLabel(role)}
                {role !== "participant" ? ` · Join code ${tournament.join_code}` : ""}
              </span>
            </Link>
          ))
        )}
        {!isGuest && (
          <Link href="/app/tournaments/new" className="button">
            Create a trip
          </Link>
        )}

        <h2>Join a trip</h2>
        <JoinForm userId={userId} needsName={!displayName} />

        <div className="spacer" />
        <SignOutButton isGuest={isGuest} />
      </div>
    </main>
  );
}
