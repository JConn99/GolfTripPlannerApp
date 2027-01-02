"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { errorMessage, formatDateRange, JOIN_CODE_LENGTH, normalizeJoinCode } from "@repo/shared";
import { createClient } from "@/lib/supabase/client";
import { SpotPicker, type OpenSpot } from "../spot-picker";

type Preview = { name: string; start_date: string | null; end_date: string | null; location: string | null };

export default function JoinAsGuestPage() {
  const router = useRouter();
  const [joinCode, setJoinCode] = useState("");
  const [preview, setPreview] = useState<Preview | null>(null);
  const [spots, setSpots] = useState<OpenSpot[]>([]);
  // Show the roster picker first when the organizer added names; "I'm not listed" moves on to the name form.
  const [notListed, setNotListed] = useState(false);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onLookUp(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const supabase = createClient();
      const [previewResult, spotsResult] = await Promise.all([
        supabase.rpc("tournament_preview", { p_join_code: joinCode }),
        supabase.rpc("tournament_open_spots", { p_join_code: joinCode }),
      ]);
      if (previewResult.error) throw previewResult.error;
      if (!previewResult.data?.length) {
        setError("No trip found with that code. Check it with your organizer.");
        return;
      }
      setSpots(spotsResult.data ?? []);
      setNotListed(false);
      setPreview(previewResult.data[0] ?? null);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }

  /** Sign in as a guest and join, either into a picked roster spot or as a new player. */
  async function join(displayName: string, spot: OpenSpot | null) {
    setError(null);
    setLoading(true);
    const supabase = createClient();
    try {
      const { error: signInError } = await supabase.auth.signInAnonymously({
        options: { data: { full_name: displayName } },
      });
      if (signInError) throw signInError;

      const { error: joinError } = await supabase.rpc("join_tournament", {
        p_join_code: joinCode,
        p_display_name: displayName,
        ...(spot ? { p_member_id: spot.member_id } : {}),
      });
      if (joinError) {
        await supabase.auth.signOut();
        throw joinError;
      }
      router.replace("/app");
      router.refresh();
    } catch (e) {
      setError(errorMessage(e));
      setLoading(false);
      if (spot) {
        // Someone may have taken the spot: refresh the list.
        const { data } = await supabase.rpc("tournament_open_spots", { p_join_code: joinCode });
        setSpots(data ?? []);
      }
    }
  }

  function onJoin(event: FormEvent) {
    event.preventDefault();
    join(name.trim(), null);
  }

  if (!preview) {
    return (
      <main className="page">
        <div className="panel">
          <span className="wordmark">The Annual</span>
          <h1>Enter your join code</h1>
          <p className="muted">Your organizer can find the 6-character join code on the trip page.</p>
          <form onSubmit={onLookUp}>
            <label>
              Join code
              <input
                value={joinCode}
                onChange={(e) => setJoinCode(normalizeJoinCode(e.target.value))}
                placeholder="ABC234"
                className="code-input"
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
          <Link href="/" className="button link">
            Back
          </Link>
        </div>
      </main>
    );
  }

  const details = [formatDateRange(preview.start_date, preview.end_date), preview.location].filter(Boolean).join(" · ");

  return (
    <main className="page">
      <div className="panel">
        <span className="wordmark">The Annual</span>
        <h1>Join {preview.name}?</h1>
        {details && <p className="muted">{details}</p>}
        {spots.length > 0 && !notListed ? (
          <>
            <SpotPicker
              spots={spots}
              disabled={loading}
              onPick={(spot) => join(spot.display_name, spot)}
              onNotListed={() => {
                setError(null);
                setNotListed(true);
              }}
            />
            {error && <p className="error" role="alert">{error}</p>}
            {loading && <p className="muted">Joining…</p>}
          </>
        ) : (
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
              {loading ? "Joining…" : "Join trip"}
            </button>
            {spots.length > 0 && (
              <button type="button" className="button link" onClick={() => setNotListed(false)} disabled={loading}>
                Back to the roster names
              </button>
            )}
          </form>
        )}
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
