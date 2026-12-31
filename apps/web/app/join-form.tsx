"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { errorMessage, JOIN_CODE_LENGTH, normalizeJoinCode } from "@repo/shared";
import { createClient } from "@/lib/supabase/client";

/** Join another tournament by code (for anyone already signed in). */
export function JoinForm({ userId, needsName }: { userId: string; needsName: boolean }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    const supabase = createClient();
    try {
      if (needsName) {
        const { error } = await supabase.from("profiles").update({ display_name: name.trim() }).eq("id", userId);
        if (error) throw error;
      }
      const { error } = await supabase.rpc("join_tournament", {
        p_join_code: joinCode,
        ...(needsName ? { p_display_name: name.trim() } : {}),
      });
      if (error) throw error;
      setJoinCode("");
      router.refresh();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit}>
      {needsName && (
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
      )}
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
      <button className="button" disabled={loading || joinCode.length !== JOIN_CODE_LENGTH || (needsName && !name.trim())}>
        {loading ? "Joining…" : "Join"}
      </button>
    </form>
  );
}
