"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  averageHandicap,
  errorMessage,
  formatHandicap,
  MAX_TEAMS,
  TEAM_COLORS,
  TEAM_NAME_MAX,
} from "@repo/shared";
import { createClient } from "@/lib/supabase/client";
import { useConfirm } from "../../confirm-dialog";
import type { RosterMember } from "./roster";

export type TeamInfo = { id: string; name: string; color: string | null };

/** Teams with their players and captain. The Organizer and Admins can add, edit and delete teams. */
export function Teams({
  tournamentId,
  teams,
  members,
  canManage,
}: {
  tournamentId: string;
  teams: TeamInfo[];
  members: RosterMember[];
  canManage: boolean;
}) {
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const unassigned = members.filter((m) => !m.teamId).length;

  if (teams.length === 0 && !canManage) return null;

  return (
    <>
      <h2 id="teams-title">Teams</h2>
      {teams.length === 0 && (
        <p className="muted small">Add the sides for your team competition, then put players on them from the roster.</p>
      )}
      {teams.map((team) =>
        editingId === team.id ? (
          <TeamForm
            key={team.id}
            tournamentId={tournamentId}
            team={team}
            usedColors={teams.map((t) => t.color)}
            onDone={() => setEditingId(null)}
          />
        ) : (
          <TeamCard
            key={team.id}
            team={team}
            players={members.filter((m) => m.teamId === team.id)}
            canManage={canManage}
            onEdit={() => {
              setAdding(false);
              setEditingId(team.id);
            }}
          />
        ),
      )}
      {canManage && teams.length > 0 && unassigned > 0 && (
        <p className="muted small">
          {unassigned === 1 ? "1 player isn't" : `${unassigned} players aren't`} on a team yet. Use Edit on the roster to
          assign them.
        </p>
      )}
      {canManage &&
        teams.length < MAX_TEAMS &&
        (adding ? (
          <TeamForm
            tournamentId={tournamentId}
            sortOrder={teams.length}
            usedColors={teams.map((t) => t.color)}
            onDone={() => setAdding(false)}
          />
        ) : (
          <button
            type="button"
            className="button secondary"
            onClick={() => {
              setEditingId(null);
              setAdding(true);
            }}
          >
            Add a team
          </button>
        ))}
    </>
  );
}

function TeamCard({
  team,
  players,
  canManage,
  onEdit,
}: {
  team: TeamInfo;
  players: RosterMember[];
  canManage: boolean;
  onEdit: () => void;
}) {
  const average = formatHandicap(averageHandicap(players.map((p) => p.handicap)));
  const sorted = [...players].sort(
    (a, b) => Number(b.isCaptain) - Number(a.isCaptain) || a.display_name.localeCompare(b.display_name),
  );

  return (
    <div className="card team-card" style={{ borderLeftColor: team.color ?? "var(--border)" }}>
      <div className="list-item-row">
        <span className="card-title">{team.name}</span>
        {canManage && (
          <button type="button" className="button link compact" onClick={onEdit} aria-label={`Edit ${team.name}`}>
            Edit
          </button>
        )}
      </div>
      <span className="team-summary">
        {players.length === 1 ? "1 player" : `${players.length} players`}
        {average !== null ? ` · average handicap ${average}` : ""}
      </span>
      {/* A little scorecard: ruled rows, player on the left, handicap in a right-hand column. */}
      {sorted.length > 0 && (
        <ul className="scorecard">
          <li className="scorecard-head" aria-hidden="true">
            <span>Player</span>
            <span>Hcp</span>
          </li>
          {sorted.map((p) => (
            <li key={p.id} className="scorecard-row">
              <span className="scorecard-name">
                {p.display_name}
                {p.isCaptain && (
                  <span className="captain-mark" role="img" aria-label="captain">
                    C
                  </span>
                )}
              </span>
              <span className="hcp">
                {p.handicap !== null ? (
                  <>
                    <span className="visually-hidden">handicap </span>
                    {formatHandicap(p.handicap)}
                  </>
                ) : (
                  <>
                    <span aria-hidden="true">–</span>
                    <span className="visually-hidden">no handicap</span>
                  </>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function TeamForm({
  tournamentId,
  team,
  sortOrder,
  usedColors,
  onDone,
}: {
  tournamentId: string;
  team?: TeamInfo;
  sortOrder?: number;
  usedColors: (string | null)[];
  onDone: () => void;
}) {
  const router = useRouter();
  const confirm = useConfirm();
  const firstFree = TEAM_COLORS.find((c) => !usedColors.includes(c.hex))?.hex ?? TEAM_COLORS[0].hex;
  const [name, setName] = useState(team?.name ?? "");
  const [color, setColor] = useState<string>(team?.color ?? firstFree);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    const supabase = createClient();
    const { error } = team
      ? await supabase.from("teams").update({ name: name.trim(), color }).eq("id", team.id)
      : await supabase
          .from("teams")
          .insert({ tournament_id: tournamentId, name: name.trim(), color, sort_order: sortOrder ?? 0 });
    setLoading(false);
    if (error) return setError(errorMessage(error));
    onDone();
    router.refresh();
  }

  async function onDelete() {
    if (!team) return;
    const ok = await confirm({
      title: `Delete ${team.name}?`,
      message: "Its players stay on the roster without a team.",
      confirmLabel: "Delete team",
    });
    if (!ok) return;
    setError(null);
    setLoading(true);
    const { error } = await createClient().from("teams").delete().eq("id", team.id);
    setLoading(false);
    if (error) return setError(errorMessage(error));
    onDone();
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="card">
      <span className="card-title">{team ? "Edit team" : "Add a team"}</span>
      <label>
        Team name
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. The Hackers"
          maxLength={TEAM_NAME_MAX}
          required
          autoFocus
        />
      </label>
      <fieldset className="swatches">
        <legend>Color</legend>
        {TEAM_COLORS.map((c) => (
          <label key={c.hex} className="swatch" title={c.name}>
            <input
              type="radio"
              name="team-color"
              value={c.hex}
              checked={color === c.hex}
              onChange={() => setColor(c.hex)}
              aria-label={c.name}
            />
            <span style={{ background: c.hex }} />
          </label>
        ))}
      </fieldset>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="button" disabled={loading || !name.trim()}>
        {team ? (loading ? "Saving…" : "Save") : loading ? "Adding…" : "Add team"}
      </button>
      <div className="row space-between">
        <button type="button" className="button link compact" onClick={onDone} disabled={loading}>
          Cancel
        </button>
        {team && (
          <button type="button" className="button link compact danger" onClick={onDelete} disabled={loading}>
            Delete team
          </button>
        )}
      </div>
    </form>
  );
}
