"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { errorMessage, formatDateRange, JOIN_CODE_LENGTH, normalizeJoinCode } from "@repo/shared";
import { createClient } from "@/lib/supabase/client";

type Preview = { name: string; start_date: string | null; end_date: string | null; location: string | null };

export default function JoinAsGuestPage() {
  const router = useRouter();
  const [joinCode, setJoinCode] = useState("");
  const [preview, setPreview] = useState<Preview | null>(null);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onLookUp(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const { data, error } = await createClient().rpc("tournament_preview", { p_join_code: joinCode });
      if (error) throw error;
      if (!data?.length) {
        setError("No tournament found with that code. Check it with your organizer.");
        return;
      }
      setPreview(data[0] ?? null);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }

  async function onJoin(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    const supabase = createClient();
    try {
      const displayName = name.trim();
      const { error: signInError } = await supabase.auth.signInAnonymously({
        options: { data: { full_name: displayName } },
      });
      if (signInError) throw signInError;

      const { error: joinError } = await supabase.rpc("join_tournament", {
        p_join_code: joinCode,
        p_display_name: displayName,
      });
      if (joinError) {
        await supabase.auth.signOut();
        throw joinError;
      }
      router.replace("/");
      router.refresh();
    } catch (e) {
      setError(errorMessage(e));
      setLoading(false);
    }
  }

  if (!preview) {
    return (
      <main className="page">
        <div className="panel">
          <h1>Enter your code</h1>
          <p className="muted">Your organizer can find the 6-character code in the tournament settings.</p>
          <form onSubmit={onLookUp}>
            <label>
              Tournament code
              <input
                value={joinCode}
                onChange={(e) => setJoinCode(normalizeJoinCode(e.target.value))}
                placeholder="ABC234"
                autoCapitalize="characters"
                autoComplete="off"
                spellCheck={false}
                required
              />
            </label>
            {error && <p className="error" role="alert">{error}</p>}
            <button className="button" disabled={loading || joinCode.length !== JOIN_CODE_LENGTH}>
              {loading ? "Checking…" : "Continue"}
            </button>
          </form>
          <Link href="/sign-in" className="button link">
            Back to sign in
          </Link>
        </div>
      </main>
    );
  }

  const details = [formatDateRange(preview.start_date, preview.end_date), preview.location].filter(Boolean).join(" · ");

  return (
    <main className="page">
      <div className="panel">
        <h1>Join {preview.name}?</h1>
        {details && <p className="muted">{details}</p>}
        <form onSubmit={onJoin}>
          <label>
            Your name
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="How the group knows you"
              autoComplete="name"
              maxLength={80}
              required
            />
          </label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="button" disabled={loading || !name.trim()}>
            {loading ? "Joining…" : "Join tournament"}
          </button>
        </form>
        <p className="muted">You can create a full account later to keep your history across devices.</p>
        <button
          type="button"
          className="button link"
          onClick={() => {
            setPreview(null);
            setError(null);
          }}
        >
          Use a different code
        </button>
      </div>
    </main>
  );
}
