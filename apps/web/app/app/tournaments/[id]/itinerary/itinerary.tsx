"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  errorMessage,
  formatDayHeading,
  formatTimeRange,
  groupByDay,
  ITINERARY_KINDS,
  ITINERARY_LOCATION_MAX,
  ITINERARY_NOTES_MAX,
  ITINERARY_TITLE_MAX,
  itineraryItemToRow,
  kindLabel,
  validateItineraryItem,
  type ItineraryInput,
  type ItineraryKind,
} from "@repo/shared";
import { createClient } from "@/lib/supabase/client";
import { useConfirm } from "../../../confirm-dialog";

type Player = { id: string; name: string };

export type ItineraryEntry = {
  id: string;
  kind: ItineraryKind;
  title: string;
  day: string;
  start_time: string | null;
  end_time: string | null;
  location: string | null;
  notes: string | null;
  /** Tee groups in order (empty until decided). */
  groups: Player[][];
};

/** The trip's schedule, day by day. The Organizer and Admins can add, edit and delete events. */
export function Itinerary({
  tournamentId,
  entries,
  roster,
  days,
  canManage,
}: {
  tournamentId: string;
  entries: ItineraryEntry[];
  roster: Player[];
  /** The trip's days (from its dates), offered first when picking a day. */
  days: string[];
  canManage: boolean;
}) {
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const schedule = groupByDay(entries);

  return (
    <section aria-labelledby="itinerary-title" className="stack itinerary">
      <div className="heading-row">
        {/* The tab above already says "Itinerary"; the heading is for screen readers. */}
        <h2 id="itinerary-title" className="visually-hidden">
          Itinerary
        </h2>
        {canManage && !adding && (
          <button
            type="button"
            className="button secondary itinerary-add"
            onClick={() => {
              setEditingId(null);
              setAdding(true);
            }}
          >
            Add to the itinerary
          </button>
        )}
      </div>

      {adding && (
        <ItemForm tournamentId={tournamentId} roster={roster} days={days} onDone={() => setAdding(false)} />
      )}

      {schedule.length === 0 && !adding && (
        <p className="muted">
          {canManage
            ? "Nothing on the schedule yet. Add tee times, dinners and plans so everyone knows where to be."
            : "Nothing on the schedule yet. Your organizer will add tee times and plans here."}
        </p>
      )}

      {schedule.map(({ day, items }) => (
        <div key={day} className="itinerary-day">
          <h3 className="itinerary-day-heading">{formatDayHeading(day)}</h3>
          <ul className="itinerary-list">
            {items.map((item) =>
              editingId === item.id ? (
                <li key={item.id} className="itinerary-editing">
                  <ItemForm
                    tournamentId={tournamentId}
                    roster={roster}
                    days={days}
                    item={item}
                    onDone={() => setEditingId(null)}
                  />
                </li>
              ) : (
                <li key={item.id} className="itinerary-row">
                  {/* Like a tee sheet: time in a mono column on the left. */}
                  <span className="itinerary-time">
                    {formatTimeRange(item.start_time, item.end_time) ?? <span className="status-italic">Time to come</span>}
                  </span>
                  <span className="itinerary-main">
                    <span className="role-caps">{kindLabel(item.kind)}</span>
                    <span className="itinerary-title">{item.title}</span>
                    {item.location && <span className="muted">{item.location}</span>}
                    {item.notes && <span className="notes muted small">{item.notes}</span>}
                    {item.kind === "tee_time" &&
                      (item.groups.length > 0 ? (
                        <span className="tee-groups">
                          {item.groups.map((g, i) => (
                            <span key={i} className="tee-group">
                              <span className="tee-group-label">Group {i + 1}</span> {g.map((p) => p.name).join(", ")}
                            </span>
                          ))}
                        </span>
                      ) : (
                        <span className="status-italic">Groups to come</span>
                      ))}
                  </span>
                  {canManage && (
                    <button
                      type="button"
                      className="button link compact"
                      onClick={() => {
                        setAdding(false);
                        setEditingId(item.id);
                      }}
                      aria-label={`Edit ${item.title}`}
                    >
                      Edit
                    </button>
                  )}
                </li>
              ),
            )}
          </ul>
        </div>
      ))}
    </section>
  );
}

function ItemForm({
  tournamentId,
  roster,
  days,
  item,
  onDone,
}: {
  tournamentId: string;
  roster: Player[];
  days: string[];
  item?: ItineraryEntry;
  onDone: () => void;
}) {
  const router = useRouter();
  const confirm = useConfirm();
  const [values, setValues] = useState<ItineraryInput>({
    kind: item?.kind ?? "tee_time",
    title: item?.title ?? "",
    day: item?.day ?? days[0] ?? "",
    startTime: item?.start_time?.slice(0, 5) ?? "",
    endTime: item?.end_time?.slice(0, 5) ?? "",
    location: item?.location ?? "",
    notes: item?.notes ?? "",
  });
  const [groups, setGroups] = useState<Player[][]>(item?.groups ?? []);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const kind = ITINERARY_KINDS.find((k) => k.kind === values.kind) ?? ITINERARY_KINDS[0]!;
  const set = (key: keyof ItineraryInput) => (e: { target: { value: string } }) =>
    setValues((v) => ({ ...v, [key]: e.target.value }));

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const problem = validateItineraryItem(values);
    if (problem) return setError(problem);
    setError(null);
    setLoading(true);
    const supabase = createClient();
    try {
      const row = itineraryItemToRow(values);
      let itemId = item?.id;
      if (itemId) {
        // .select() so a blocked update (e.g. no longer an admin) shows an error instead of "saved".
        const { data, error } = await supabase.from("itinerary_items").update(row).eq("id", itemId).select("id");
        if (error) throw error;
        if (!data?.length) throw new Error("You can't change this event anymore.");
      } else {
        const { data, error } = await supabase
          .from("itinerary_items")
          .insert({ ...row, tournament_id: tournamentId })
          .select("id")
          .single();
        if (error) throw error;
        itemId = data.id;
      }
      // Tee groups are optional; save them (all at once) only for tee times.
      if (values.kind === "tee_time" && (item || groups.some((g) => g.length > 0))) {
        const payload = groups.filter((g) => g.length > 0).map((g) => g.map((p) => p.id));
        const { error } = await supabase.rpc("set_tee_time_groups", { p_item_id: itemId, p_groups: payload });
        if (error) throw error;
      }
      onDone();
      router.refresh();
    } catch (e) {
      setError(errorMessage(e));
      setLoading(false);
    }
  }

  async function onDelete() {
    if (!item) return;
    const ok = await confirm({ title: `Delete ${item.title}?`, message: "It comes off everyone's itinerary.", confirmLabel: "Delete" });
    if (!ok) return;
    setLoading(true);
    const { data, error } = await createClient().from("itinerary_items").delete().eq("id", item.id).select("id");
    if (error || !data?.length) {
      setError(error ? errorMessage(error) : "You can't change this event anymore.");
      setLoading(false);
      return;
    }
    onDone();
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="card itinerary-form">
      <span className="card-title">{item ? "Edit event" : "Add to the itinerary"}</span>
      <fieldset className="kind-picker">
        <legend>Type</legend>
        {ITINERARY_KINDS.map((k) => (
          <label key={k.kind} className={values.kind === k.kind ? "kind-option selected" : "kind-option"}>
            <input
              type="radio"
              name="kind"
              value={k.kind}
              checked={values.kind === k.kind}
              onChange={() => setValues((v) => ({ ...v, kind: k.kind }))}
            />
            {k.label}
          </label>
        ))}
      </fieldset>
      <label>
        {kind.titleLabel}
        <input value={values.title} onChange={set("title")} placeholder={kind.titlePlaceholder} maxLength={ITINERARY_TITLE_MAX} required />
      </label>
      <div className="row">
        <label>
          Day
          <input type="date" value={values.day} onChange={set("day")} required />
        </label>
        <label>
          Starts
          <input type="time" value={values.startTime} onChange={set("startTime")} step={300} />
          {values.startTime && (
            <button type="button" className="button link compact align-self-start" onClick={() => setValues((v) => ({ ...v, startTime: "", endTime: "" }))}>
              Clear<span className="visually-hidden"> start time</span>
            </button>
          )}
        </label>
        <label>
          Ends
          <input type="time" value={values.endTime} onChange={set("endTime")} step={300} />
          {values.endTime && (
            <button type="button" className="button link compact align-self-start" onClick={() => setValues((v) => ({ ...v, endTime: "" }))}>
              Clear<span className="visually-hidden"> end time</span>
            </button>
          )}
        </label>
      </div>
      <p className="muted small">Times are local to the trip. Leave the time empty if it isn&apos;t set yet.</p>
      <label>
        {values.kind === "travel" ? "From / to" : "Address"}
        <input value={values.location} onChange={set("location")} maxLength={ITINERARY_LOCATION_MAX} placeholder="Optional" />
      </label>
      <label>
        Notes
        <textarea value={values.notes} onChange={set("notes")} maxLength={ITINERARY_NOTES_MAX} rows={2} placeholder="Optional" />
      </label>
      {values.kind === "tee_time" && <GroupsEditor roster={roster} groups={groups} onChange={setGroups} />}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <button className="button" disabled={loading || !values.title.trim()}>
        {loading ? "Saving…" : item ? "Save" : "Add to the itinerary"}
      </button>
      <div className="row space-between">
        <button type="button" className="button link compact" onClick={onDone} disabled={loading}>
          Cancel
        </button>
        {item && (
          <button type="button" className="button link compact danger" onClick={onDelete} disabled={loading}>
            Delete
          </button>
        )}
      </div>
    </form>
  );
}

/** Optional tee groups: add groups and pick players from the roster (each player in at most one group). */
function GroupsEditor({
  roster,
  groups,
  onChange,
}: {
  roster: Player[];
  groups: Player[][];
  onChange: (groups: Player[][]) => void;
}) {
  const taken = new Set(groups.flat().map((p) => p.id));
  const available = roster.filter((p) => !taken.has(p.id));

  return (
    <fieldset className="groups-editor">
      <legend>Groups</legend>
      <p className="muted small">Optional. Leave this empty and set the groups on the day if they aren&apos;t decided yet.</p>
      {groups.map((group, gi) => (
        <div key={gi} className="group-editor">
          <div className="heading-row">
            <span className="tee-group-label">Group {gi + 1}</span>
            <button
              type="button"
              className="button link compact"
              onClick={() => onChange(groups.filter((_, i) => i !== gi))}
              aria-label={`Remove group ${gi + 1}`}
            >
              Remove group
            </button>
          </div>
          <ul className="group-players">
            {group.map((p) => (
              <li key={p.id}>
                {p.name}
                <button
                  type="button"
                  className="button link compact"
                  onClick={() => onChange(groups.map((g, i) => (i === gi ? g.filter((x) => x.id !== p.id) : g)))}
                  aria-label={`Remove ${p.name} from group ${gi + 1}`}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
          {available.length > 0 && (
            <label className="visually-labelled">
              <span className="visually-hidden">Add a player to group {gi + 1}</span>
              <select
                value=""
                onChange={(e) => {
                  const p = roster.find((x) => x.id === e.target.value);
                  if (p) onChange(groups.map((g, i) => (i === gi ? [...g, p] : g)));
                }}
              >
                <option value="">Add a player…</option>
                {available.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      ))}
      <button type="button" className="button link compact align-self-start" onClick={() => onChange([...groups, []])}>
        Add a group
      </button>
    </fieldset>
  );
}
