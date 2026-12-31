// Tournament helpers shared by the web and mobile apps (plain TS, no platform APIs).

import type { Enums } from './database.types';

export const TOURNAMENT_NAME_MAX = 120;
export const LOCATION_MAX = 200;
export const DESCRIPTION_MAX = 2000;

const ROLE_LABELS: Record<Enums<'tournament_role'>, string> = {
  organizer: 'Organizer',
  admin: 'Admin',
  participant: 'Participant',
};

export function roleLabel(role: Enums<'tournament_role'>): string {
  return ROLE_LABELS[role];
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** True if the string looks like a database id (guards URLs before querying). */
export function isUuid(value: string): boolean {
  return UUID_PATTERN.test(value);
}

export type TournamentDetailsInput = {
  name: string;
  location: string;
  startDate: string; // yyyy-mm-dd or ''
  endDate: string; // yyyy-mm-dd or ''
  description: string;
};

/** Validate form input; returns a user-facing message, or null when it's fine. */
export function validateTournamentDetails(input: TournamentDetailsInput): string | null {
  if (!input.name.trim()) return 'Give the tournament a name.';
  if (input.name.trim().length > TOURNAMENT_NAME_MAX) return `Keep the name under ${TOURNAMENT_NAME_MAX} characters.`;
  if (input.endDate && !input.startDate) return 'Add a start date too.';
  if (input.startDate && input.endDate && input.endDate < input.startDate) return 'The end date is before the start date.';
  return null;
}

/** Turn form input into a database row: trimmed, with empty fields as null. */
export function tournamentDetailsToRow(input: TournamentDetailsInput) {
  const orNull = (s: string) => (s.trim() ? s.trim() : null);
  return {
    name: input.name.trim(),
    location: orNull(input.location),
    start_date: orNull(input.startDate),
    end_date: orNull(input.endDate),
    description: orNull(input.description),
  };
}
