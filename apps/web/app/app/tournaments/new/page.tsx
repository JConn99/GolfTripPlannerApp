import Link from "next/link";
import { AppHeader } from "../../app-header";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { TournamentForm } from "../tournament-form";

export default async function NewTournamentPage() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const claims = auth?.claims;
  if (!claims) redirect("/app/sign-in");
  const isGuest = claims.is_anonymous === true;

  return (
    <>
      <AppHeader isGuest={isGuest} />
      <main className="page with-bar">
        <div className="panel">
          <Link href="/app" className="back-link">
            ← Your trips
          </Link>
          <h1>Create a trip</h1>
          {isGuest ? (
            <>
              <p className="muted">
                Guests can join trips but can&apos;t create them. Create an
                account to start your own.
              </p>
              <Link href="/app/create-account" className="button">
                Create an account
              </Link>
            </>
          ) : (
            <TournamentForm mode="create" />
          )}
        </div>
      </main>
    </>
  );
}
