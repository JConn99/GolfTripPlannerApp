"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { EMAIL_PATTERN, errorMessage, normalizeEmailCode } from "@repo/shared";
import { createClient } from "@/lib/supabase/client";

export default function SignInPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(action: () => Promise<void>) {
    setError(null);
    setLoading(true);
    try {
      await action();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }

  const onSendCode = (event: FormEvent) => {
    event.preventDefault();
    run(async () => {
      const { error } = await createClient().auth.signInWithOtp({ email: email.trim() });
      if (error) throw error;
      setCodeSent(true);
    });
  };

  const onVerify = (event: FormEvent) => {
    event.preventDefault();
    run(async () => {
      const { error } = await createClient().auth.verifyOtp({ email: email.trim(), token: code, type: "email" });
      if (error) throw error;
      router.replace("/");
      router.refresh();
    });
  };

  return (
    <main className="page">
      <div className="panel">
        <h1 className="wordmark">The Annual</h1>
        <p className="muted">Sign in to plan your trip, see your team and follow the scores.</p>

        {!codeSent ? (
          <form onSubmit={onSendCode}>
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
              {loading ? "Sending…" : "Email me a code"}
            </button>
            {/* Dev only: email delivery isn't set up yet, so codes for the seeded test account are issued by hand. */}
            {process.env.NODE_ENV === "development" && (
              <button
                type="button"
                className="button link"
                disabled={!EMAIL_PATTERN.test(email.trim())}
                onClick={() => {
                  setCodeSent(true);
                  setError(null);
                }}
              >
                I already have a code (dev only)
              </button>
            )}
          </form>
        ) : (
          <form onSubmit={onVerify}>
            <p>We sent a 6-digit code to {email.trim()}.</p>
            <label>
              Code
              <input
                value={code}
                onChange={(e) => setCode(normalizeEmailCode(e.target.value))}
                placeholder="123456"
                inputMode="numeric"
                autoComplete="one-time-code"
                required
              />
            </label>
            {error && <p className="error" role="alert">{error}</p>}
            <button className="button" disabled={loading || code.length !== 6}>
              {loading ? "Signing in…" : "Sign in"}
            </button>
            <button
              type="button"
              className="button link"
              onClick={() => {
                setCodeSent(false);
                setCode("");
                setError(null);
              }}
            >
              Use a different email
            </button>
          </form>
        )}

        <p className="muted">Got a join code from your organizer?</p>
        <Link href="/join" className="button secondary">
          Join as a guest
        </Link>
      </div>
    </main>
  );
}
