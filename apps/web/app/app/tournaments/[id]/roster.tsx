"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  DISPLAY_NAME_MAX,
  errorMessage,
  formatHandicap,
  parseHandicap,
  roleLabel,
  type TournamentRole,
} from "@repo/shared";
import { createClient } from "@/lib/supabase/client";
import { useConfirm } from "../../confirm-dialog";
import type { TeamInfo } from "./teams";

export type RosterMember = {
  id: string;
  isSelf: boolean;
  hasJoined: boolean;
  display_name: string;
  role: TournamentRole;
  handicap: number | null;
  teamId: string | null;
  teamName: string | null;
  isCaptain: boolean;
};

const ROLE_ORDER = { organizer: 0, admin: 1, participant: 2 } as const;

/** The roster. The Organizer and Admins can add, edit and remove players. */
export function Roster({
  tournamentId,
  members,
  teams,
  canManage,
}: {
  tournamentId: string;
  members: RosterMember[];
  teams: TeamInfo[];
  canManage: boolean;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const roster = [...members].sort(
    (a, b) => ROLE_ORDER[a.role] - ROLE_ORDER[b.role] || a.display_name.localeCompare(b.display_name),
  );

  return (
    <>
      <h2 id="roster-title" className="heading-row">
        Roster <span className="count">{roster.length}</span>
      </h2>
      <ul className="list">
        {roster.map((m) =>
          editingId === m.id ? (
            <li key={m.id} className="list-item">
              <EditMember member={m} teams={teams} members={members} onDone={() => setEditingId(null)} />
            </li>
          ) : (
            <li key={m.id} className="list-item list-item-row">
              <span className="list-item-main">
                <span>
                  {m.display_name}
                  {m.isSelf && <span className="muted"> (you)</span>}
                </span>
                <MemberMeta m={m} />
              </span>
              {m.handicap !== null && (
                <span className="hcp">
                  <span className="visually-hidden">handicap </span>
                  {formatHandicap(m.handicap)}
                </span>
              )}
              {canManage && (
                <button
                  type="button"
                  className="button link compact"
                  onClick={() => {
                    setAdding(false);
                    setEditingId(m.id);
                  }}
                  aria-label={`Edit ${m.display_name}`}
                >
                  Edit
                </button>
              )}
            </li>
          ),
        )}
      </ul>
      {canManage &&
        (adding ? (
          <AddPlayer tournamentId={tournamentId} onDone={() => setAdding(false)} />
        ) : (
          <button
            type="button"
            className="button secondary"
            onClick={() => {
              setEditingId(null);
              setAdding(true);
            }}
          >
            Add a player
          </button>
        ))}
      {canManage && roster.some((m) => !m.hasJoined) && (
        <p className="muted small">
          Add players before they join so you can set up the roster and teams early. They&apos;ll pick their name when they join.
        </p>
      )}
    </>
  );
}

/** Printed-roster style: role in serif capitals, circled C for captain, team, then status in italic. */
function MemberMeta({ m }: { m: RosterMember }) {
  if (m.role === "participant" && !m.isCaptain && m.hasJoined && !m.teamName) return null;
  return (
    <span className="member-meta">
      {m.role !== "participant" && <span className="role-caps">{roleLabel(m.role)}</span>}
      {m.isCaptain && (
        <span className="captain-mark" role="img" aria-label="captain">
          C
        </span>
      )}
      {m.teamName && <span>{m.teamName}</span>}
      {!m.hasJoined && <span className="status-italic">Hasn&apos;t joined yet</span>}
    </span>
  );
}

function AddPlayer({ tournamentId, onDone }: { tournamentId: string; onDone: () => void }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [handicap, setHandicap] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const parsed = parseHandicap(handicap);
    if ("error" in parsed) return setError(parsed.error);
    setError(null);
    setLoading(true);
    const { error } = await createClient()
      .from("tournament_members")
      .insert({ tournament_id: tournamentId, display_name: name.trim(), handicap: parsed.value });
    setLoading(false);
    if (error) return setError(errorMessage(error));
    // Keep the form open for the next player.
    setName("");
    setHandicap("");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="card">
      <span className="card-title">Add a player</span>
      <div className="row">
        <label className="grow">
          Name
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={DISPLAY_NAME_MAX} required autoFocus />
        </label>
        <label className="narrow">
          Handicap
          <input value={handicap} onChange={(e) => setHandicap(e.target.value)} placeholder="Optional" inputMode="decimal" />
        </label>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="button" disabled={loading || !name.trim()}>
        {loading ? "Adding…" : "Add player"}
      </button>
      <button type="button" className="button link" onClick={onDone} disabled={loading}>
        Done
      </button>
    </form>
  );
}

function EditMember({
  member,
  teams,
  members,
  onDone,
}: {
  member: RosterMember;
  teams: TeamInfo[];
  members: RosterMember[];
  onDone: () => void;
}) {
  const router = useRouter();
  const confirm = useConfirm();
  const [name, setName] = useState(member.display_name);
  const [handicap, setHandicap] = useState(member.handicap === null ? "" : formatHandicap(member.handicap)!);
  const [isAdmin, setIsAdmin] = useState(member.role === "admin");
  const [teamId, setTeamId] = useState(member.teamId ?? "");
  const [isCaptain, setIsCaptain] = useState(member.isCaptain);
  const currentCaptain = teamId ? members.find((m) => m.teamId === teamId && m.isCaptain && m.id !== member.id) : undefined;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { isSelf } = member;
  const isOrganizer = member.role === "organizer";
  // Only people with an account can be Admins; you can't change your own role.
  const canChangeRole = !isOrganizer && !isSelf && member.hasJoined;
  // The Organizer's row can't be removed, and you leave rather than remove yourself.
  const canRemove = !isOrganizer && !isSelf;
  // Undo a wrong roster pick: frees the spot so the right person can claim it.
  const canUnlink = !isOrganizer && !isSelf && member.hasJoined;

  async function onSave(event: FormEvent) {
    event.preventDefault();
    const parsed = parseHandicap(handicap);
    if ("error" in parsed) return setError(parsed.error);
    setError(null);
    setLoading(true);
    const supabase = createClient();
    const captain = Boolean(teamId) && isCaptain;
    // One captain per team: hand the armband over from the current captain first.
    if (captain && currentCaptain) {
      const { error } = await supabase.from("tournament_members").update({ is_captain: false }).eq("id", currentCaptain.id);
      if (error) {
        setLoading(false);
        return setError(errorMessage(error));
      }
    }
    const { error } = await supabase
      .from("tournament_members")
      .update({
        display_name: name.trim(),
        handicap: parsed.value,
        team_id: teamId || null,
        is_captain: captain,
        ...(canChangeRole ? { role: isAdmin ? ("admin" as const) : ("participant" as const) } : {}),
      })
      .eq("id", member.id);
    setLoading(false);
    if (error) return setError(errorMessage(error));
    onDone();
    router.refresh();
  }

  async function onUnlink() {
    const ok = await confirm({
      title: `Free up ${member.display_name}'s spot?`,
      message:
        "Use this if the wrong person picked this name. They'll leave the trip, the name stays on the roster, and they can rejoin with the join code and pick again.",
      confirmLabel: "Free up spot",
    });
    if (!ok) return;
    setError(null);
    setLoading(true);
    const { error } = await createClient().rpc("unlink_member", { p_member_id: member.id });
    setLoading(false);
    if (error) return setError(errorMessage(error));
    onDone();
    router.refresh();
  }

  async function onRemove() {
    const ok = await confirm(
      member.hasJoined
        ? {
            title: `Remove ${member.display_name} from the roster and the trip?`,
            message: "They can rejoin with the join code.",
            confirmLabel: "Remove",
          }
        : { title: `Remove ${member.display_name} from the roster?`, confirmLabel: "Remove" },
    );
    if (!ok) return;
    setError(null);
    setLoading(true);
    const { error } = await createClient().from("tournament_members").delete().eq("id", member.id);
    setLoading(false);
    if (error) return setError(errorMessage(error));
    onDone();
    router.refresh();
  }

  return (
    <form onSubmit={onSave}>
      <div className="row">
        <label className="grow">
          Name
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={DISPLAY_NAME_MAX} required autoFocus />
        </label>
        <label className="narrow">
          Handicap
          <input value={handicap} onChange={(e) => setHandicap(e.target.value)} placeholder="Optional" inputMode="decimal" />
        </label>
      </div>
      {teams.length > 0 && (
        <label>
          Team
          <select
            value={teamId}
            onChange={(e) => {
              setTeamId(e.target.value);
              if (e.target.value !== member.teamId) setIsCaptain(false);
            }}
          >
            <option value="">No team</option>
            {teams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </label>
      )}
      {teamId && (
        <label className="checkbox">
          <input type="checkbox" checked={isCaptain} onChange={(e) => setIsCaptain(e.target.checked)} />
          {currentCaptain ? `Team captain (replaces ${currentCaptain.display_name})` : "Team captain"}
        </label>
      )}
      {canChangeRole && (
        <label className="checkbox">
          <input type="checkbox" checked={isAdmin} onChange={(e) => setIsAdmin(e.target.checked)} />
          Admin: can edit the trip, roster and teams
        </label>
      )}
      {canUnlink && (
        <button type="button" className="button link compact align-start" onClick={onUnlink} disabled={loading}>
          Wrong person? Free up this spot
        </button>
      )}
      {error && <p className="error" role="alert">{error}</p>}
      <button className="button" disabled={loading || !name.trim()}>
        {loading ? "Saving…" : "Save"}
      </button>
      <div className="row space-between">
        <button type="button" className="button link compact" onClick={onDone} disabled={loading}>
          Cancel
        </button>
        {canRemove && (
          <button type="button" className="button link compact danger" onClick={onRemove} disabled={loading}>
            Remove from roster
          </button>
        )}
      </div>
    </form>
  );
}
