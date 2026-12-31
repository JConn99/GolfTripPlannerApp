import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { TournamentForm } from "../tournament-form";

export default async function NewTournamentPage() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const claims = auth?.claims;
  if (!claims) redirect("/sign-in");
  const isGuest = claims.is_anonymous === true;

  return (
    <main className="page">
      <div className="panel">
        <Link href="/" className="back-link">
          ← Your tournaments
        </Link>
        <h1>Create a tournament</h1>
        {isGuest ? (
          <p className="muted">
            Guests can join tournaments but can&apos;t create them. Sign in with your email to start your own.
          </p>
        ) : (
          <TournamentForm mode="create" />
        )}
      </div>
    </main>
  );
}
