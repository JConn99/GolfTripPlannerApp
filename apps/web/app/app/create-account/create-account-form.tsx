"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { errorMessage, PASSWORD_MIN, validateSignUp } from "@repo/shared";
import { createClient } from "@/lib/supabase/client";
import { PasswordField } from "../password-field";

export function CreateAccountForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  // Step 1 (email) makes the user permanent at once. If step 2 (password) then fails, only retry step 2,
  // or they'd be left with an account they can't log back in to.
  const [emailLinked, setEmailLinked] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const problem = validateSignUp({ email, password });
    if (problem) return setError(problem);
    setError(null);
    setLoading(true);
    const supabase = createClient();
    try {
      // updateUser (not signUp) keeps the same user id, so trips and roster spots carry over.
      // With email confirmation off the user becomes permanent at once; then the password can be set.
      if (!emailLinked) {
        const { error: emailError } = await supabase.auth.updateUser({ email: email.trim() });
        if (emailError) throw emailError;
        setEmailLinked(true);
      }
      const { error: passwordError } = await supabase.auth.updateUser({ password });
      if (passwordError) throw passwordError;
      // The old token still says is_anonymous: true until it's refreshed.
      const { error: refreshError } = await supabase.auth.refreshSession();
      if (refreshError) throw refreshError;
      router.replace("/app");
      router.refresh();
    } catch (e) {
      setError(errorMessage(e));
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit}>
      <label>
        Email
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          autoComplete="email"
          readOnly={emailLinked}
          required
        />
      </label>
      {emailLinked && <p className="muted small">Your email is saved. Set a password to finish.</p>}
      <PasswordField
        value={password}
        onChange={setPassword}
        autoComplete="new-password"
        hint={`At least ${PASSWORD_MIN} characters.`}
      />
      {error && <p className="error" role="alert">{error}</p>}
      <button className="button" disabled={loading}>
        {loading ? "Saving…" : emailLinked ? "Set password" : "Create account"}
      </button>
    </form>
  );
}
