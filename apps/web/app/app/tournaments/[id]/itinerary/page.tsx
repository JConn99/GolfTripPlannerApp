import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { formatDateRange, isUuid, roleLabel, tripDays } from "@repo/shared";
import { createClient } from "@/lib/supabase/server";
import { AppHeader } from "../../../app-header";
import { TripTabs } from "../trip-tabs";
import { Itinerary, type ItineraryEntry } from "./itinerary";

export default async function ItineraryPage(props: PageProps<"/app/tournaments/[id]/itinerary">) {
  const { id } = await props.params;
  if (!isUuid(id)) notFound();

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const claims = auth?.claims;
  if (!claims) redirect("/app/sign-in");
  const userId = claims.sub;

  // RLS returns only trips the user is on; the itinerary and tee groups likewise.
  const [tripResult, membersResult, itemsResult] = await Promise.all([
    supabase.from("tournaments").select("id, name, start_date, end_date, location").eq("id", id).maybeSingle(),
    supabase.from("tournament_members").select("id, user_id, display_name, role").eq("tournament_id", id).order("display_name"),
    supabase
      .from("itinerary_items")
      .select("id, kind, title, day, start_time, end_time, location, notes, tee_time_players(member_id, group_no)")
      .eq("tournament_id", id)
      .order("day")
      .order("start_time", { nullsFirst: true }),
  ]);

  const trip = tripResult.data;
  if (!trip) {
    if (tripResult.error) throw new Error(tripResult.error.message);
    notFound();
  }

  const members = membersResult.data ?? [];
  const me = members.find((m) => m.user_id === userId);
  const canManage = me?.role === "organizer" || me?.role === "admin";
  // Only display fields reach the browser (no account ids).
  const roster = members.map((m) => ({ id: m.id, name: m.display_name }));
  const names = new Map(roster.map((m) => [m.id, m.name]));

  const entries: ItineraryEntry[] = (itemsResult.data ?? []).map((item) => {
    const groups: { id: string; name: string }[][] = [];
    for (const p of [...item.tee_time_players].sort((a, b) => a.group_no - b.group_no)) {
      (groups[p.group_no - 1] ??= []).push({ id: p.member_id, name: names.get(p.member_id) ?? "Player" });
    }
    return {
      id: item.id,
      kind: item.kind,
      title: item.title,
      day: item.day,
      start_time: item.start_time,
      end_time: item.end_time,
      location: item.location,
      notes: item.notes,
      groups: groups.filter(Boolean),
    };
  });

  const dates = formatDateRange(trip.start_date, trip.end_date);

  return (
    <>
      <AppHeader isGuest={claims.is_anonymous === true} />
      <main className="app-main">
        <Link href="/app" className="back-link">
          ← Your trips
        </Link>
        <div className="stack">
          <p className="label">
            <span>
              The trip
              {me && (
                <>
                  <span aria-hidden="true"> · </span>
                  <span className="visually-hidden">, </span>
                  {roleLabel(me.role)}
                </>
              )}
            </span>
          </p>
          <h1 className="trip-name">{trip.name}</h1>
          {dates && <p className="trip-dates">{dates}</p>}
          {trip.location && <p className="trip-place">{trip.location}</p>}
        </div>
        <TripTabs tripId={trip.id} current="itinerary" />
        {itemsResult.error ? (
          <p className="error" role="alert">
            Couldn&apos;t load the itinerary. Refresh to try again.
          </p>
        ) : (
          <Itinerary
            tournamentId={trip.id}
            entries={entries}
            roster={roster}
            days={tripDays(trip.start_date, trip.end_date)}
            canManage={canManage}
          />
        )}
      </main>
    </>
  );
}
