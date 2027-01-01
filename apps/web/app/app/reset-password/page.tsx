"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { errorMessage, PASSWORD_MIN, validatePassword } from "@repo/shared";
import { createClient } from "@/lib/supabase/client";
import { PasswordField } from "../password-field";

/** Reached from a reset link via /auth/confirm, which signs the user in first. */
export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const problem = validatePassword(password);
    if (problem) return setError(problem);
    setError(null);
    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({ password });
    if (error) {
      setLoading(false);
      return setError(errorMessage(error));
    }
    // People reset when they think someone else has their account: end every other session.
    await supabase.auth.signOut({ scope: "others" });
    router.replace("/app");
    router.refresh();
  }

  return (
    <main className="page">
      <div className="panel">
        <span className="wordmark">The Annual</span>
        <h1>Set a new password</h1>
        <form onSubmit={onSubmit}>
          <PasswordField
            label="New password"
            value={password}
            onChange={setPassword}
            autoComplete="new-password"
            hint={`At least ${PASSWORD_MIN} characters.`}
          />
          {error && <p className="error" role="alert">{error}</p>}
          <button className="button" disabled={loading}>
            {loading ? "Saving…" : "Save password"}
          </button>
        </form>
      </div>
    </main>
  );
}
