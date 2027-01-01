"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { errorMessage, formatDateRange, type TournamentDetails } from "@repo/shared";
import { createClient } from "@/lib/supabase/client";
import { useConfirm } from "../../confirm-dialog";
import { TournamentForm } from "../tournament-form";

/** The tournament's name and details, with an Edit form for the Organizer and Admins. */
export function Details({ tournament, canEdit }: { tournament: TournamentDetails; canEdit: boolean }) {
  const [editing, setEditing] = useState(false);

  if (editing) {
    return (
      <>
        <h1>Edit details</h1>
        <p className="muted">{tournament.name}</p>
        <TournamentForm mode="edit" tournament={tournament} onDone={() => setEditing(false)} />
      </>
    );
  }

  const dates = formatDateRange(tournament.start_date, tournament.end_date);
  return (
    <>
      <h1>{tournament.name}</h1>
      {(dates || tournament.location) && (
        <p className="muted">{[dates, tournament.location].filter(Boolean).join(" · ")}</p>
      )}
      {tournament.description && <p className="notes">{tournament.description}</p>}
      {canEdit && !dates && !tournament.location && (
        <p className="muted small">No dates or location yet.</p>
      )}
      {canEdit && (
        <button type="button" className="button secondary" onClick={() => setEditing(true)}>
          Edit details
        </button>
      )}
    </>
  );
}

export function CopyCodeButton({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);

  async function onClick() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard can be blocked; the code is on screen to copy by hand.
    }
  }

  return (
    <button type="button" className="button link align-start" onClick={onClick}>
      {copied ? "Copied" : "Copy join code"}
    </button>
  );
}

/** Organizer: delete the tournament. Everyone else: leave it. */
export function LeaveOrDelete({
  tournamentId,
  tournamentName,
  memberId,
  isOrganizer,
}: {
  tournamentId: string;
  tournamentName: string;
  memberId: string;
  isOrganizer: boolean;
}) {
  const router = useRouter();
  const confirm = useConfirm();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onClick() {
    const ok = await confirm(
      isOrganizer
        ? {
            title: `Delete "${tournamentName}"?`,
            message: "This removes it for everyone, including the roster and teams. It can't be undone.",
            confirmLabel: "Delete trip",
          }
        : { title: `Leave "${tournamentName}"?`, message: "You'll need the join code to get back in.", confirmLabel: "Leave trip" },
    );
    if (!ok) return;

    setError(null);
    setLoading(true);
    const supabase = createClient();
    const { error } = isOrganizer
      ? await supabase.from("tournaments").delete().eq("id", tournamentId)
      : await supabase.from("tournament_members").delete().eq("id", memberId);
    if (error) {
      setError(errorMessage(error));
      setLoading(false);
      return;
    }
    router.replace("/app");
    router.refresh();
  }

  return (
    <>
      {error && <p className="error" role="alert">{error}</p>}
      <button type="button" className="button link danger" onClick={onClick} disabled={loading}>
        {isOrganizer ? (loading ? "Deleting…" : "Delete trip") : loading ? "Leaving…" : "Leave trip"}
      </button>
    </>
  );
}
