"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { errorMessage, JOIN_CODE_LENGTH, normalizeJoinCode } from "@repo/shared";
import { createClient } from "@/lib/supabase/client";
import { SpotPicker, type OpenSpot } from "./spot-picker";

/**
 * Join another tournament by code (for anyone already signed in). If the
 * organizer added names to the roster, the joiner first picks theirs.
 */
export function JoinForm({ userId, needsName }: { userId: string; needsName: boolean }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [joinCode, setJoinCode] = useState("");
  // null = code not checked yet; [] = no open spots
  const [spots, setSpots] = useState<OpenSpot[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function reset() {
    setJoinCode("");
    setSpots(null);
    setName("");
    setError(null);
  }

  /** Join as a new player, or into a picked roster spot. */
  async function join(spot: OpenSpot | null) {
    setError(null);
    setLoading(true);
    const supabase = createClient();
    try {
      const displayName = spot ? spot.display_name : name.trim();
      // Save a profile name only for "I'm not listed": a picked spot's name was typed by the organizer.
      if (needsName && !spot) {
        const { error } = await supabase.from("profiles").update({ display_name: displayName }).eq("id", userId);
        if (error) throw error;
      }
      const { error } = await supabase.rpc("join_tournament", {
        p_join_code: joinCode,
        ...(needsName && !spot ? { p_display_name: displayName } : {}),
        ...(spot ? { p_member_id: spot.member_id } : {}),
      });
      if (error) throw error;
      reset();
      router.refresh();
    } catch (e) {
      setError(errorMessage(e));
      if (spot) {
        // Someone may have taken the spot: refresh the list.
        const { data } = await supabase.rpc("tournament_open_spots", { p_join_code: joinCode });
        setSpots(data ?? []);
      }
    } finally {
      setLoading(false);
    }
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (spots !== null) return join(null); // "I'm not listed" path, or no open spots
    setError(null);
    setLoading(true);
    const supabase = createClient();
    try {
      const { data, error } = await supabase.rpc("tournament_open_spots", { p_join_code: joinCode });
      if (error) throw error;
      if (data.length > 0) {
        setSpots(data);
        return;
      }
      setSpots([]);
      // No roster names to pick from: join straight away unless we still need a name.
      if (!needsName) await join(null);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }

  if (spots && spots.length > 0) {
    return (
      <>
        <SpotPicker spots={spots} disabled={loading} onPick={join} onNotListed={() => setSpots([])} />
        {error && <p className="error" role="alert">{error}</p>}
        {loading && <p className="muted">Joining…</p>}
        <button type="button" className="button link" onClick={reset} disabled={loading}>
          Use a different code
        </button>
      </>
    );
  }

  const askName = needsName && spots !== null;
  return (
    <form onSubmit={onSubmit}>
      <label>
        Join code
        <input
          value={joinCode}
          onChange={(e) => {
            setJoinCode(normalizeJoinCode(e.target.value));
            setSpots(null);
          }}
          placeholder="ABC234"
          className="code-input"
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          required
        />
      </label>
      {askName && (
        <label>
          Your name
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="How the group knows you"
            autoComplete="name"
            maxLength={80}
            required
            autoFocus
          />
        </label>
      )}
      {error && <p className="error" role="alert">{error}</p>}
      <button className="button" disabled={loading || joinCode.length !== JOIN_CODE_LENGTH || (askName && !name.trim())}>
        {loading ? "Joining…" : spots === null ? "Continue" : "Join trip"}
      </button>
    </form>
  );
}
