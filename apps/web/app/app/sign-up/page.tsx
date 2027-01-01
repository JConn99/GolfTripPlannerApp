"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { DISPLAY_NAME_MAX, errorMessage, PASSWORD_MIN, validateSignUp } from "@repo/shared";
import { createClient } from "@/lib/supabase/client";
import { PasswordField } from "../password-field";

export default function SignUpPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [checkEmail, setCheckEmail] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const problem = validateSignUp({ name, email, password });
    if (problem) return setError(problem);
    setError(null);
    setLoading(true);
    const { data, error } = await createClient().auth.signUp({
      email: email.trim(),
      password,
      // The database copies full_name into the new profile's display name.
      options: { data: { full_name: name.trim() } },
    });
    if (error) {
      setLoading(false);
      return setError(errorMessage(error));
    }
    if (!data.session) {
      // Email confirmation is on: the account exists but can't be used until the link is clicked.
      setLoading(false);
      return setCheckEmail(true);
    }
    router.replace("/app");
    router.refresh();
  }

  if (checkEmail) {
    return (
      <main className="page">
        <div className="panel">
          <span className="wordmark">The Annual</span>
          <h1>Check your email</h1>
          <p className="muted">We sent a link to {email.trim()}. Open it to confirm your address, then log in.</p>
          <Link href="/app/sign-in" className="button">
            Log in
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="page">
      <div className="panel">
        <Link href="/" className="back-link">
          ← Back
        </Link>
        <span className="wordmark">The Annual</span>
        <h1>Create an account</h1>
        <form onSubmit={onSubmit}>
          <label>
            Your name
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="How the group knows you"
              autoComplete="name"
              maxLength={DISPLAY_NAME_MAX}
              required
            />
          </label>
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
          <PasswordField
            value={password}
            onChange={setPassword}
            autoComplete="new-password"
            hint={`At least ${PASSWORD_MIN} characters.`}
          />
          {error && <p className="error" role="alert">{error}</p>}
          <button className="button" disabled={loading}>
            {loading ? "Creating account…" : "Create account"}
          </button>
        </form>
        <p className="muted">
          Already have an account? <Link href="/app/sign-in">Log in</Link>
        </p>
      </div>
    </main>
  );
}
