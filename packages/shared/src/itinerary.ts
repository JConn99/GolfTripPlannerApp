// Itinerary helpers shared by the web and mobile apps (plain TS, no platform APIs).
// Days are yyyy-mm-dd and times are "HH:MM" or "HH:MM:SS" local wall-clock times at the trip.

import type { Enums, Tables } from './database.types';

export type ItineraryKind = Enums<'itinerary_kind'>;
export type ItineraryItem = Tables<'itinerary_items'>;

export const ITINERARY_TITLE_MAX = 120;
export const ITINERARY_LOCATION_MAX = 200;
export const ITINERARY_NOTES_MAX = 2000;

/** Event types in the order the "add" form offers them. */
export const ITINERARY_KINDS: { kind: ItineraryKind; label: string; titleLabel: string; titlePlaceholder: string }[] = [
  { kind: 'tee_time', label: 'Tee time', titleLabel: 'Course', titlePlaceholder: 'e.g. The North Course' },
  { kind: 'dinner', label: 'Dinner', titleLabel: 'Restaurant', titlePlaceholder: 'e.g. The Steakhouse' },
  { kind: 'travel', label: 'Travel', titleLabel: 'What', titlePlaceholder: 'e.g. Flight to Raleigh' },
  { kind: 'event', label: 'Other event', titleLabel: 'What', titlePlaceholder: 'e.g. Putting contest' },
];

export function kindLabel(kind: ItineraryKind): string {
  return ITINERARY_KINDS.find((k) => k.kind === kind)?.label ?? 'Event';
}

/** "08:30:00" → "8:30 AM"; null → null. */
export function formatTime(value: string | null | undefined): string | null {
  if (!value) return null;
  const match = /^(\d{1,2}):(\d{2})/.exec(value);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = match[2];
  const suffix = hours >= 12 ? 'PM' : 'AM';
  const h12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${h12}:${minutes} ${suffix}`;
}

/** "8:30 AM – 10:00 AM", "8:30 AM", or null when there's no start time (to be decided). */
export function formatTimeRange(start: string | null, end: string | null): string | null {
  const from = formatTime(start);
  if (!from) return null;
  const to = formatTime(end);
  return to ? `${from} – ${to}` : from;
}

/** "2027-04-10" → "Saturday, Apr 10" (the day heading in the schedule). */
export function formatDayHeading(day: string): string {
  return new Date(`${day}T00:00:00`).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });
}

/** Items in schedule order: by day, then by time (untimed items first, as "all day"), then by title. */
export function sortItinerary<T extends Pick<ItineraryItem, 'day' | 'start_time' | 'title'>>(items: T[]): T[] {
  return [...items].sort(
    (a, b) =>
      a.day.localeCompare(b.day) ||
      (a.start_time ?? '').localeCompare(b.start_time ?? '') ||
      a.title.localeCompare(b.title),
  );
}

/** Groups sorted items into days: [{ day, items }]. */
export function groupByDay<T extends Pick<ItineraryItem, 'day' | 'start_time' | 'title'>>(items: T[]) {
  const days: { day: string; items: T[] }[] = [];
  for (const item of sortItinerary(items)) {
    const last = days[days.length - 1];
    if (last && last.day === item.day) last.items.push(item);
    else days.push({ day: item.day, items: [item] });
  }
  return days;
}

export type ItineraryInput = {
  kind: ItineraryKind;
  title: string;
  day: string; // yyyy-mm-dd
  startTime: string; // "HH:MM" or ''
  endTime: string; // "HH:MM" or ''
  location: string;
  notes: string;
};

/** Returns a user-facing message, or null when the event is fine. */
export function validateItineraryItem(input: ItineraryInput): string | null {
  const titleLabel = ITINERARY_KINDS.find((k) => k.kind === input.kind)?.titleLabel ?? 'Name';
  if (!input.title.trim()) return `Add the ${titleLabel.toLowerCase() === 'what' ? 'event name' : titleLabel.toLowerCase()}.`;
  if (input.title.trim().length > ITINERARY_TITLE_MAX) return `Keep it under ${ITINERARY_TITLE_MAX} characters.`;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.day)) return 'Pick a day.';
  if (input.endTime && !input.startTime) return 'Add a start time too.';
  if (input.startTime && input.endTime && input.endTime < input.startTime) return 'The end time is before the start time.';
  return null;
}

/** Form input → database row: trimmed, empty optional fields as null. */
export function itineraryItemToRow(input: ItineraryInput) {
  const orNull = (s: string) => (s.trim() ? s.trim() : null);
  return {
    kind: input.kind,
    title: input.title.trim(),
    day: input.day,
    start_time: orNull(input.startTime),
    end_time: orNull(input.endTime),
    location: orNull(input.location),
    notes: orNull(input.notes),
  };
}

/** Days from start to end inclusive (yyyy-mm-dd), for offering the trip's days; [] if no start date. */
export function tripDays(start: string | null, end: string | null): string[] {
  if (!start) return [];
  const out: string[] = [];
  const last = end && end >= start ? end : start;
  const d = new Date(`${start}T00:00:00`);
  for (let i = 0; i < 31; i++) {
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    out.push(iso);
    if (iso >= last) break;
    d.setDate(d.getDate() + 1);
  }
  return out;
}
