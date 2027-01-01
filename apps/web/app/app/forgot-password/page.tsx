"use client";

import { Suspense, useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { EMAIL_PATTERN, errorMessage } from "@repo/shared";
import { createClient } from "@/lib/supabase/client";

export default function ForgotPasswordPage() {
  return (
    <Suspense>
      <ForgotPassword />
    </Suspense>
  );
}

function ForgotPassword() {
  // /auth/confirm sends people back here when a reset link has expired or was already used.
  const expired = useSearchParams().get("error") === "link";
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(
    expired ? "That link has expired or was already used. Ask for a new one." : null,
  );

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    // The email's link comes from the Supabase "Reset password" template (→ /auth/confirm), so no redirectTo here.
    const { error } = await createClient().auth.resetPasswordForEmail(email.trim());
    setLoading(false);
    if (error) return setError(errorMessage(error));
    setSent(true);
  }

  return (
    <main className="page">
      <div className="panel">
        <Link href="/app/sign-in" className="back-link">
          ← Back to log in
        </Link>
        <h1>Reset your password</h1>
        {sent ? (
          // Same message whether or not the account exists, so this can't be used to check who has one.
          <p className="muted">If there&apos;s an account for {email.trim()}, we&apos;ve emailed it a link to set a new password.</p>
        ) : (
          <form onSubmit={onSubmit}>
            <p className="muted">Enter your email and we&apos;ll send you a link to set a new password.</p>
            <label>
              Email
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                required
              />
            </label>
            {error && <p className="error" role="alert">{error}</p>}
            <button className="button" disabled={loading || !EMAIL_PATTERN.test(email.trim())}>
              {loading ? "Sending…" : "Send reset link"}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
