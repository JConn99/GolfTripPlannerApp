// Auth/join helpers shared by the web and mobile apps (plain TS, no platform APIs).

export const JOIN_CODE_LENGTH = 6;

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Normalize what a user types into a join code: uppercase letters/digits, max 6. */
export function normalizeJoinCode(input: string): string {
  return input.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, JOIN_CODE_LENGTH);
}

/** Keep only digits, max 6, for the emailed sign-in code. */
export function normalizeEmailCode(input: string): string {
  return input.replace(/\D/g, '').slice(0, 6);
}

/** "Apr 10, 2027 – Apr 13, 2027", or a single date, or null when there's no start date. */
export function formatDateRange(start: string | null, end: string | null): string | null {
  if (!start) return null;
  const fmt = (d: string) =>
    new Date(`${d}T00:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  return end && end !== start ? `${fmt(start)} – ${fmt(end)}` : fmt(start);
}

/** Turn a Supabase/unknown error into a message fit for the user. */
export function errorMessage(error: unknown): string {
  if (error && typeof error === 'object' && 'message' in error && typeof error.message === 'string') {
    if (/token has expired or is invalid/i.test(error.message)) return 'That code is wrong or has expired.';
    if (/rate limit/i.test(error.message)) return 'Too many attempts. Wait a minute and try again.';
    if (/invalid join code/i.test(error.message)) return 'No tournament found with that code.';
    if (/roster spot is no longer available/i.test(error.message)) return 'Someone just took that spot. Pick another name, or join with your own.';
    if (/at most 8 teams/i.test(error.message)) return 'A tournament can have up to 8 teams.';
    if (/teams_tournament_id_name_key/.test(error.message)) return 'There\'s already a team with that name.';
    if (/one_captain_per_team/.test(error.message)) return 'That team already has a captain. Refresh and try again.';
    if (/must be signed in/i.test(error.message)) return 'Your session has ended. Sign in again.';
    if (/tournaments_dates_ordered/.test(error.message)) return 'The end date is before the start date.';
    if (/failed to fetch|network request failed/i.test(error.message)) return "Couldn't connect. Check your connection and try again.";
    // Database errors carry a 5-character SQLSTATE code; their raw text describes
    // the schema, so anything not mapped above gets the generic message.
    if ('code' in error && typeof error.code === 'string' && /^[0-9A-Z]{5}$/.test(error.code)) {
      return 'Something went wrong. Please try again.';
    }
    return error.message;
  }
  return 'Something went wrong. Please try again.';
}
