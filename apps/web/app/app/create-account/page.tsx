import Link from "next/link";
import { AppHeader } from "../app-header";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { CreateAccountForm } from "./create-account-form";

/** Guest → full account. Only for guests; everyone else already has one. */
export default async function CreateAccountPage() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const claims = auth?.claims;
  if (!claims) redirect("/app/sign-in");
  if (claims.is_anonymous !== true) redirect("/app");

  return (
    <>
      <AppHeader isGuest={true} />
      <main className="page with-bar">
        <div className="panel">
          <Link href="/app" className="back-link">
            ← Your trips
          </Link>
          <h1>Create an account</h1>
          <p className="muted">
            Keep your trips and your spot on the roster, and log in on any
            device. Guest access only works in this browser.
          </p>
          <CreateAccountForm />
        </div>
      </main>
    </>
  );
}
