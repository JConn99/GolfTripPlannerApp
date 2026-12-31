"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  DESCRIPTION_MAX,
  errorMessage,
  LOCATION_MAX,
  TOURNAMENT_NAME_MAX,
  tournamentDetailsToRow,
  validateTournamentDetails,
  type TournamentDetails,
  type TournamentDetailsInput,
} from "@repo/shared";
import { createClient } from "@/lib/supabase/client";

type Props =
  | { mode: "create" }
  | { mode: "edit"; tournament: TournamentDetails; onDone: () => void };

/** Name, dates, location and notes. Creates a tournament, or edits one. */
export function TournamentForm(props: Props) {
  const router = useRouter();
  const initial = props.mode === "edit" ? props.tournament : null;
  const [values, setValues] = useState<TournamentDetailsInput>({
    name: initial?.name ?? "",
    location: initial?.location ?? "",
    startDate: initial?.start_date ?? "",
    endDate: initial?.end_date ?? "",
    description: initial?.description ?? "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = (key: keyof TournamentDetailsInput) => (e: { target: { value: string } }) =>
    setValues((v) => ({ ...v, [key]: e.target.value }));

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const problem = validateTournamentDetails(values);
    if (problem) return setError(problem);
    setError(null);
    setLoading(true);
    const supabase = createClient();
    try {
      const row = tournamentDetailsToRow(values);
      if (props.mode === "create") {
        const { data, error } = await supabase.from("tournaments").insert(row).select("id").single();
        if (error) throw error;
        router.push(`/tournaments/${data.id}`);
        router.refresh();
        return; // stay in the loading state while the page changes
      }
      const { error } = await supabase.from("tournaments").update(row).eq("id", props.tournament.id);
      if (error) throw error;
      props.onDone();
      router.refresh();
    } catch (e) {
      setError(errorMessage(e));
    }
    setLoading(false);
  }

  return (
    <form onSubmit={onSubmit}>
      <label>
        Tournament name
        <input
          value={values.name}
          onChange={set("name")}
          placeholder="e.g. The 2027 Invitational"
          maxLength={TOURNAMENT_NAME_MAX}
          required
        />
      </label>
      <div className="row">
        <label>
          Starts
          <input type="date" value={values.startDate} onChange={set("startDate")} />
        </label>
        <label>
          Ends
          <input type="date" value={values.endDate} min={values.startDate || undefined} onChange={set("endDate")} />
        </label>
      </div>
      <label>
        Location
        <input value={values.location} onChange={set("location")} placeholder="e.g. Pinehurst, NC" maxLength={LOCATION_MAX} />
      </label>
      <label>
        Notes
        <textarea
          value={values.description}
          onChange={set("description")}
          placeholder="Anything the group should know"
          maxLength={DESCRIPTION_MAX}
          rows={3}
        />
      </label>
      {props.mode === "create" && <p className="muted small">Only the name is needed now. You can fill in the rest later.</p>}
      {error && <p className="error" role="alert">{error}</p>}
      <button className="button" disabled={loading || !values.name.trim()}>
        {props.mode === "create" ? (loading ? "Creating…" : "Create tournament") : loading ? "Saving…" : "Save changes"}
      </button>
      {props.mode === "edit" && (
        <button type="button" className="button link" onClick={props.onDone} disabled={loading}>
          Cancel
        </button>
      )}
    </form>
  );
}
