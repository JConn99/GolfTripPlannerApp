// Tournament helpers shared by the web and mobile apps (plain TS, no platform APIs).

import type { Enums, Tables } from './database.types';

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

/** The fields a tournament page shows and edits (excludes join_code and created_by). */
export type TournamentDetails = Pick<
  Tables<'tournaments'>,
  'id' | 'name' | 'description' | 'location' | 'start_date' | 'end_date'
>;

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

export const DISPLAY_NAME_MAX = 80;
export const HANDICAP_MIN = -10; // a "+10" handicap
export const HANDICAP_MAX = 54;

/**
 * Parse a handicap as golfers write it: "12", "12.4", or "+2.1" for a plus
 * handicap (stored as -2.1). Empty input means no handicap.
 * Returns { value } or { error } with a user-facing message.
 */
export function parseHandicap(input: string): { value: number | null } | { error: string } {
  const text = input.trim();
  if (!text) return { value: null };
  const match = /^([+-]?)(\d{1,2}(?:\.\d)?)$/.exec(text);
  if (!match) return { error: 'Enter a handicap like 12, 8.4 or +2.1.' };
  const magnitude = Number(match[2]);
  const value = match[1] === '+' || match[1] === '-' ? -magnitude : magnitude;
  if (value < HANDICAP_MIN || value > HANDICAP_MAX) return { error: 'Handicaps run from +10 to 54.' };
  return { value: value === 0 ? 0 : value };
}

/** Show a stored handicap the way golfers write it: 12.4, or +2.1 for plus handicaps. */
export function formatHandicap(value: number | null): string | null {
  if (value === null || value === undefined) return null;
  const n = Number(value);
  return n < 0 ? `+${Math.abs(n)}` : String(n);
}

export const TEAM_NAME_MAX = 60;
export const MAX_TEAMS = 8;

/**
 * Team color choices (docs/BRAND.md §5 "Team colors"): three brand colors plus
 * two muted additions. Order matters: new teams take the first unused color,
 * so the default pair is navy vs burgundy. Each is at least 3:1 on ivory.
 */
export const TEAM_COLORS = [
  { name: 'Midnight navy', hex: '#263448' },
  { name: 'Burgundy', hex: '#812F35' },
  { name: 'Clubhouse green', hex: '#173C32' },
  { name: 'Lake blue', hex: '#3E6E96' },
  { name: 'Old gold', hex: '#8C6D1F' },
] as const;

/** Average handicap of the players who have one, to one decimal; null if none do. */
export function averageHandicap(handicaps: (number | null)[]): number | null {
  const known = handicaps.filter((h): h is number => h !== null && h !== undefined).map(Number);
  if (known.length === 0) return null;
  return Math.round((known.reduce((a, b) => a + b, 0) / known.length) * 10) / 10;
}
