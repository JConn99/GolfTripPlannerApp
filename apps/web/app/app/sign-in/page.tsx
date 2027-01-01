"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { errorMessage } from "@repo/shared";
import { createClient } from "@/lib/supabase/client";
import { PasswordField } from "../password-field";

export default function LogInPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    const { error } = await createClient().auth.signInWithPassword({ email: email.trim(), password });
    if (error) {
      setLoading(false);
      return setError(errorMessage(error));
    }
    router.replace("/app");
    router.refresh();
  }

  return (
    <main className="page">
      <div className="panel">
        <Link href="/" className="back-link">
          ← Back
        </Link>
        <span className="wordmark">The Annual</span>
        <h1>Log in</h1>
        <form onSubmit={onSubmit}>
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
          <PasswordField value={password} onChange={setPassword} autoComplete="current-password" />
          <Link href="/app/forgot-password" className="button link compact align-start">
            Forgot password?
          </Link>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="button" disabled={loading || !email.trim() || !password}>
            {loading ? "Logging in…" : "Log in"}
          </button>
        </form>
        <p className="muted">
          New here? <Link href="/app/sign-up">Create an account</Link>
        </p>
      </div>
    </main>
  );
}
