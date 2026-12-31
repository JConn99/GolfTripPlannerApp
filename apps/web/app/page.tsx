import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { JoinForm } from "./join-form";
import { SignOutButton } from "./sign-out-button";

export default async function HomePage() {
  const supabase = await createClient();

  // getClaims() verifies the token (the proxy also redirects signed-out users).
  const { data: auth } = await supabase.auth.getClaims();
  const claims = auth?.claims;
  if (!claims) redirect("/sign-in");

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
        <h1>{displayName ? `Hi, ${displayName}` : "Welcome"}</h1>
        <p className="muted">{isGuest ? "Signed in as a guest" : claims.email}</p>
        {loadError && <p className="error" role="alert">Couldn&apos;t load your data: {loadError.message}</p>}

        <h2>Your tournaments</h2>
        {tournaments.length === 0 ? (
          <p className="muted">You&apos;re not in any tournaments yet. Ask your organizer for a code.</p>
        ) : (
          tournaments.map(({ role, tournament }) => (
            <div key={tournament.id} className="card">
              <span className="card-title">{tournament.name}</span>
              <span className="card-meta">
                {role[0]!.toUpperCase() + role.slice(1)}
                {role !== "participant" ? ` · Code ${tournament.join_code}` : ""}
              </span>
            </div>
          ))
        )}

        <h2>Join a tournament</h2>
        <JoinForm userId={userId} needsName={!displayName} />

        <div className="spacer" />
        <SignOutButton isGuest={isGuest} />
      </div>
    </main>
  );
}
