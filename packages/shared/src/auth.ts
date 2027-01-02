// Auth/join helpers shared by the web and mobile apps (plain TS, no platform APIs).

export const JOIN_CODE_LENGTH = 6;

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Normalize what a user types into a join code: uppercase letters/digits, max 6. */
export function normalizeJoinCode(input: string): string {
  return input.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, JOIN_CODE_LENGTH);
}

/** Minimum account password length (length only, no forced symbols: current guidance favors length). */
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 72; // Supabase Auth (bcrypt) ignores anything longer

/** Check a new password; returns a user-facing message, or null when it's fine. */
export function validatePassword(password: string): string | null {
  if (password.length < PASSWORD_MIN) return `Use at least ${PASSWORD_MIN} characters.`;
  if (password.length > PASSWORD_MAX) return `Use ${PASSWORD_MAX} characters or fewer.`;
  return null;
}

/** Check the create-account form; returns a user-facing message, or null when it's fine. */
export function validateSignUp(input: { name?: string; email: string; password: string }): string | null {
  if (input.name !== undefined && !input.name.trim()) return 'Add your name.';
  if (!EMAIL_PATTERN.test(input.email.trim())) return 'Enter a valid email address.';
  return validatePassword(input.password);
}

/** "Apr 10, 2027 – Apr 13, 2027", or a single date, or null when there's no start date. */
export function formatDateRange(start: string | null, end: string | null): string | null {
  if (!start) return null;
  const fmt = (d: string) =>
    new Date(`${d}T00:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  return end && end !== start ? `${fmt(start)} – ${fmt(end)}` : fmt(start);
}

/**
 * A same-site path to redirect to, or the fallback. Parses first and compares origins, because prefix checks
 * alone miss tricks like "/%09/evil.com" (the URL parser drops the tab and it becomes //evil.com).
 * requestUrl is the full URL of the current request (it supplies the origin).
 */
export function safeRedirectPath(next: string | null, requestUrl: string, fallback: string): string {
  if (!next) return fallback;
  try {
    const origin = new URL(requestUrl).origin;
    const url = new URL(next, requestUrl);
    if (url.origin !== origin) return fallback;
    // "/.//evil.com" resolves to the same-origin path "//evil.com", which a later redirect would treat as
    // another site. Never hand back a path starting with two slashes (or a backslash).
    if (/^\/[\/\\]/.test(url.pathname)) return fallback;
    return url.pathname + url.search;
  } catch {
    return fallback;
  }
}

/** Turn a Supabase/unknown error into a message fit for the user. */
export function errorMessage(error: unknown): string {
  if (error && typeof error === 'object' && 'message' in error && typeof error.message === 'string') {
    if (/token has expired or is invalid|otp_expired/i.test(error.message)) return 'That link has expired or was already used. Ask for a new one.';
    if (/invalid login credentials/i.test(error.message)) return 'Wrong email or password.';
    if (/user already registered|email_exists|already been registered/i.test(error.message)) {
      return 'There\'s already an account with that email. Log in instead.';
    }
    if (/email not confirmed/i.test(error.message)) return 'Confirm your email address first, using the link we sent you.';
    if (/password should be|weak.?password/i.test(error.message)) return `Use at least ${PASSWORD_MIN} characters.`;
    if (/same.?password|different from the old/i.test(error.message)) return 'Choose a different password from your current one.';
    if (/rate limit/i.test(error.message)) return 'Too many attempts. Wait a minute and try again.';
    if (/invalid join code/i.test(error.message)) return 'No trip found with that code.';
    if (/roster spot is no longer available/i.test(error.message)) return 'Someone just took that spot. Pick another name, or join with your own.';
    if (/at most 8 teams/i.test(error.message)) return 'A trip can have up to 8 teams.';
    if (/teams_tournament_id_name_key/.test(error.message)) return 'There\'s already a team with that name.';
    if (/one_captain_per_team/.test(error.message)) return 'That team already has a captain. Refresh and try again.';
    if (/must be signed in/i.test(error.message)) return 'Your session has ended. Sign in again.';
    if (/tournaments_dates_ordered/.test(error.message)) return 'The end date is before the start date.';
    if (/itinerary_items_end_after_start/.test(error.message)) return 'The end time is before the start time.';
    if (/not on this trip/i.test(error.message)) return 'That player isn\'t on this trip.';
    if (/tee_time_players_pkey/.test(error.message)) return 'A player can only be in one group.';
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
