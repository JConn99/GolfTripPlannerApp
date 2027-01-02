"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { errorMessage, formatDateRange, roleLabel, type TournamentDetails, type TournamentRole } from "@repo/shared";
import { createClient } from "@/lib/supabase/client";
import { useConfirm } from "../../confirm-dialog";
import { TournamentForm } from "../tournament-form";

/** The trip header (a printed invitation: label, name, dates, place), with an Edit form for the Organizer and Admins. */
export function Details({
  tournament,
  canEdit,
  viewerRole,
  children,
}: {
  tournament: TournamentDetails;
  canEdit: boolean;
  viewerRole: TournamentRole | null;
  /** Shown between the header and the Edit button (the join-code strip), so the order matches the mobile app. */
  children?: ReactNode;
}) {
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
    // Laptop: the invitation on the left, the join-code strip and Edit on the right. Phone: stacked in that order.
    <div className="trip-top">
      <div className="stack">
        <p className="label">
          {/* One span, so the label's flex gap only separates the rule from the text. */}
          <span>
            The trip
            {viewerRole && (
              <>
                <span aria-hidden="true"> · </span>
                <span className="visually-hidden">, </span>
                {roleLabel(viewerRole)}
              </>
            )}
          </span>
        </p>
        <h1 className="trip-name">{tournament.name}</h1>
        {dates && <p className="trip-dates">{dates}</p>}
        {tournament.location && <p className="trip-place">{tournament.location}</p>}
        {tournament.description && <p className="notes">{tournament.description}</p>}
        {canEdit && !dates && !tournament.location && <p className="muted small">No dates or location yet.</p>}
      </div>
      {(children || canEdit) && (
        <div className="stack">
          {children}
          {canEdit && (
            <button type="button" className="button secondary" onClick={() => setEditing(true)}>
              Edit details
            </button>
          )}
        </div>
      )}
    </div>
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
    <>
      <button type="button" className="button link compact" onClick={onClick} aria-label="Copy join code">
        {copied ? "Copied" : "Copy"}
      </button>
      {/* Announce the result; a changed label on a focused button often isn't read out. */}
      <span className="visually-hidden" role="status" aria-live="polite">
        {copied ? "Join code copied" : ""}
      </span>
    </>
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
