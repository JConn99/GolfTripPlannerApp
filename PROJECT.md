# Golf Trip Planner App — Project Context

> This document is the source of truth for all product and technical decisions. Update it as decisions are made or change. Any developer or AI agent should be able to read this and have full context to contribute.

## Where we are (updated 2027-01-01)

- **Working name:** The Annual (placeholder; see `docs/BRAND.md`). Brand styling is in on web and mobile: palette, Libre Caslon + Inter, text logo, "trip" wording, styled confirm dialog on web.
- **Web:** trip setup is complete (the code calls a trip a "tournament"): create/edit/delete a trip, roster (players added before they join, handicaps, Admins), claiming a roster spot when joining, and teams with captains.
- **Mobile (iOS app):** at parity with the web: sign-in (email code + guest join), home screen, create/edit/delete/leave a trip, roster, teams, and the "Are you on the roster?" picker when joining (signed in or as a guest). Tested in Expo Go on an iPhone.
- **Next up (options, roughly in recommended order):**
  1. Email delivery setup (owner task, ~10 min in Supabase; unblocks real sign-ins and the deferred-testing list in the Backlog).
  2. Remaining foundations: Google/Apple sign-in and guest → account upgrade; automated tests.
  3. Next MVP feature: group chat or finances (scoring is on hold, see Open Questions); the itinerary after the foundations.
- **How we work:** build on a branch → run the review gates (CLAUDE.md) → fix findings → owner approves → commit, push, open PR → owner merges on GitHub → `git checkout main && git pull`.

---

## 1. What We're Building

An all-in-one platform for informal friend groups who organize annual golf trips and Ryder Cup-style competitions. Think: trip planning, participant management, group communication, financial tracking, and live scoring — all in one place.

**Target user:** Friend groups organizing annual golf trips. Not golf clubs, businesses, or professional tournament organizers.

**Core problem:** One person in the group ends up doing everything — coordinating dates, managing money, organizing teams, communicating updates. This app makes that significantly easier while creating a better experience for everyone attending.

**Key differentiators:**
- Built for friend groups, not enterprises
- Simpler, more social, more affordable than competitors (Golf Genius, ForeLeft!, Hoofr)
- Strong live Ryder Cup-style scoring experience
- Integrates trip planning, communication, finances, and competition in one place

---

## 2. Product Decisions

### Platforms
- **Primary:** iOS App Store (React Native + Expo)
- **Secondary:** Web (Next.js) — primarily for admin-heavy tasks; participants default to mobile
- Both platforms are in scope from the start
- **Website = landing page first (decided 2027-01-01):** the root of the site is a public marketing site that feels like a real website (home, how it works, features, live-scoring showcase, FAQ; a blog later). The logged-in web app moves under **`/app`** on the same Next.js project (one deploy); "Log in" on the site goes there. Blog tooling is undecided (Markdown in the repo is the likely default)

### MVP Feature Priority
1. Tournament setup + participant management
2. Live scoring (replicating jrnrc-score.org)
3. Group communication
4. Financial management
5. Trip logistics
6. Polls and forms

### Authentication
- **Email + password** — a typical sign-up / log-in (decided 2027-01-01, replacing email codes): welcome screen → *Create an account* (name, email, password) or *Log in*; passwords 8+ characters, length only; *Forgot password?* emails a link to the web reset page (works for requests from the phone too)
- **Email confirmation:** off during development (email delivery isn't set up); **turn it on before launch** (Backlog)
- **Social login** (Google, Apple) — to add as buttons on the welcome screen once provider accounts exist
- **Guest access** — join via code/link, no account required; guests can *Create an account* later (email + password) and keep everything
- Progressive identity: guests are nudged to create an account at natural moments
- Guest-to-account migration must be planned from the start (link historical data)
- **Decision:** guests are Supabase **anonymous users**. Converting with `linkIdentity()` (Google/Apple) or `updateUser({ email })` keeps the same user id, so all their data carries over with no migration. Requires *Anonymous sign-ins* and *Manual linking* to be enabled in Supabase Auth settings.

### Tournaments
- Multiple tournaments supported per user/group
- Tournament can be created before all details are known (name, dates, location, etc. are all optional at creation)
- All tournament details remain editable after creation

### Roles and Permissions
| Role | Description |
|---|---|
| **Organizer** | Creates the tournament. Full access. One per tournament. |
| **Admin** | Assigned by Organizer. Full access. Multiple allowed. |
| **Participant** | Can score their own matches, send messages, view trip info. |
| **Guest** | Same as Participant but no persistent account. Not a stored role: a Participant whose login is anonymous. |

The only functional difference between Organizer and Admin is who created the tournament.

### Financial Management
- Admin/Organizer only — participants do not see the financial dashboard
- Track: who has paid, how much each person owes, money collected, expenses paid, outstanding expenses, overall financial position

### Live Scoring
- Must replicate the experience at jrnrc-score.org (built by project collaborator)
- Ryder Cup-style team competition
- Real-time updates
- Quick access from phone home screen is a goal (widget or similar)
- Existing scoring site code is the starting point — reuse as much as possible

### Competition Format
- Ryder Cup-style, two teams
- ~32 participants, wide range of handicaps (scratch to 30+)
- Formats include: two-man scramble, four-ball, alternate shot, singles, gross match play
- No handicap-based scoring
- Format should be configurable, not hard-coded

### Itinerary (decided 2027-01-01, inspired by Hoofr — see `docs/research/hoofr.md`)
- A trip itinerary made of specific events: tee times (with player groups), dinner reservations, and other events (travel, activities)
- **Shareable:** the itinerary (or a day of it) can be shared outside the app, e.g. as an image carrying the app's logo once the brand exists. Doubles as a growth loop
- Top priority among the logistics features
- **Weather** is not planned; maybe far in the future
- **v1 (decided 2027-01-01):** event types **tee time, dinner, travel, other event**; each has a day, optional start/end time (local wall-clock time at the trip, no time zone), place and notes. **Organizer and admins** add and edit; everyone on the trip reads. Tee times can have **player groups, optional** (often decided on the day; "Groups to come" until then). Sharing outside the app is the **next PR**
- **Where it lives:** mobile = its own **bottom tab** inside each trip (Trip · Itinerary); web = its own page under the trip with Overview · Itinerary tabs

### Competitive positioning
- **Live Ryder Cup-style scoring is the main differentiator.** Hoofr (closest competitor, iPhone-only) has records/points but no live hole-by-hole scoring
- Adding players and putting them on teams must be very fast (Hoofr does this well)

### Communication
- Group chat
- Admin announcements
- Tournament updates and notifications
- Goal: eliminate need for separate group texts and email threads

### Polls and Forms
- Availability polls
- Voting (e.g., team captains)
- Custom questionnaires
- Replace current use of Google Forms

---

## 3. Technical Architecture

### Monorepo Structure
```
GolfTripPlannerApp/
├── apps/
│   ├── web/          ← Next.js 16 + TypeScript (admin + web experience)
│   └── mobile/       ← Expo (React Native + TypeScript, iOS primary)
├── packages/
│   ├── shared/       ← shared types, utilities, constants
│   ├── ui/           ← shared UI components
│   ├── eslint-config/
│   └── typescript-config/
└── turbo.json
```

### Tech Stack
| Layer | Technology |
|---|---|
| Mobile | React Native + Expo + TypeScript |
| Web | Next.js 16 + TypeScript |
| Backend | Supabase (Postgres, Auth, Realtime, Storage, Edge Functions) |
| Monorepo | Turborepo |
| Source control | GitHub |
| Web hosting | Vercel |
| Mobile builds | Expo EAS |

### Authentication (mobile — `apps/mobile/src/`)
- Expo Router with protected routes: `welcome` (landing), `sign-up`, `sign-in` (log in), `forgot-password`, `join` when signed out; `(app)` when signed in (`src/app/_layout.tsx`)
- `src/lib/auth.tsx` — `AuthProvider` / `useAuth()`: session, `isGuest`, `signUp` (name → `full_name` → profile display name; returns `needsConfirmation` when there's no session), `signIn` (`signInWithPassword`), `resetPassword` (`resetPasswordForEmail`; the link opens the web reset page), `upgradeGuest`, guest join, sign-out
- **Guest → account:** `(app)/create-account.tsx` (home shows a "Keep your trips" card to guests): `updateUser({ email })` → `updateUser({ password })` → `refreshSession()`; same user id, so trips and roster spots carry over. Needs email confirmation off; if the email already has an account, the guest is told to log in (their guest trips don't move over, see Backlog)
- `PasswordField` (Show/Hide, iOS password autofill hints) in `src/components/ui.tsx`
- **Look:** "traditional golf, modern tech" (BRAND.md §5): deep green welcome screen (`Screen dark`, `BodyOnDark`, `light`/`ghost`/`linkLight` buttons), ivory invitation-style trip header with a join-code strip, invitation-style `Eyebrow` labels (serif capitals after a fine rule), JetBrains Mono for numbers only (`Mono`, `Field mono`), roles as serif-capital `Tag`s, a circled `CaptainMark`, scorecard-style team cards (ruled rows, HCP column). Tokens `colors.deep/gold/onDeep…` and `fonts.mono` in `ui.tsx`, fonts loaded in `app/_layout.tsx`
- **Guest:** code → preview → name → `signInAnonymously` (name stored as `full_name`) → `join_tournament`; a failed join signs the guest back out
- Guest join (`join.tsx`) and home join both show the roster picker (`src/components/spot-picker.tsx`) when the tournament has unclaimed spots; `joinAsGuest(code, name, memberId?)` claims one

### Tournament setup (mobile — `apps/mobile/src/`)
- Screens under `src/app/(app)/`: `index.tsx` (home: your tournaments, create, join), `tournaments/new.tsx`, `tournaments/[id]/index.tsx` (details, join code + native Share for Organizer/Admins, teams, roster, delete / leave), `[id]/edit.tsx`, `[id]/add-player.tsx`, `[id]/members/[memberId].tsx` (name, handicap, team, captain, Admin, free up spot, remove), `[id]/teams/new.tsx`, `[id]/teams/[teamId].tsx`
- Same Supabase calls, RLS and `packages/shared` helpers as the web. `src/lib/tournament.ts`: `useTournament(id)` loads tournament + roster + teams and reloads whenever the screen is focused; `confirm()` wraps `Alert` for delete/leave/remove
- Forms in `src/components/` (`tournament-form.tsx`, `team-form.tsx`, `date-field.tsx`); shared primitives in `src/components/ui.tsx`
- No native stack headers (they didn't render reliably in Expo Go); each screen has an in-screen `BackLink`
- Dates use `@react-native-community/datetimepicker` (works in Expo Go; config plugin in `app.json`)
- **Blocked on setup:** password-reset (and, later, confirmation) emails need **custom SMTP** (free-plan projects created after Jun 3 2026 can't edit templates on the built-in sender, and it only delivers to team members). Google/Apple need provider credentials.

### Authentication (web — `apps/web/`)
- `proxy.ts` (Next 16's renamed middleware) → `lib/supabase/proxy.ts`: refreshes the session on every request with `getClaims()` (verifies the token; never trust `getSession()` on the server), the marketing site (everything outside `/app`) and `/auth/confirm` are public; signed-out visitors to `/app/*` go to `/app/sign-in`, and signed-in users are sent from `/app/sign-in`, `/app/sign-up`, `/app/join`, `/app/forgot-password` to `/app`. Old paths (`/sign-in`, `/tournaments/…`, …) redirect to their `/app` versions (`next.config.js`)
- **Marketing site** at `/` (`app/page.tsx`, sections and styles in `app/_landing/`): sticky nav, dark hero with a self-playing example scoreboard (`scoreboard.tsx`, labelled *Preview*, pauses for reduced motion), before/after, how it works ("HOLE 01–04"), features (available vs *Coming soon*), numbered FAQ, CTA, footer. Fonts: Libre Caslon, Inter, JetBrains Mono (`--font-mono`); the font variables are set on `<html>` so `globals.css` can use them on `:root`
- **App pages** (all under `/app`, in `app/app/`, with `app/app/layout.tsx` providing the confirm dialog): `/app/sign-up` (name, email, password), `/app/sign-in` (log in, "Forgot password?"), `/app/forgot-password`, `/app/reset-password` (set a new password; reached signed in via the email link), `/app/create-account` (guest → account, guests only), `/app/join` (guest: code → preview → name), `/app` (server-rendered home: your trips, join by code, "Keep your trips" card for guests, log out). `password-field.tsx` has the Show/Hide toggle
- `/auth/confirm` (route handler): links in Supabase auth emails land here with `token_hash` + `type` (+ `next`); it calls `verifyOtp` and redirects (same-site `next` only). Works in any browser, unlike the default PKCE link, so a reset requested from the phone can be finished on the web. The *Reset password* email template must link to `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/app/reset-password` (set up with SMTP, see Backlog)
- Trip pages: `/app/tournaments/new` (create; non-guests only), `/app/tournaments/[id]` (details, join code for Organizer/Admins, Teams section, Roster, edit details, delete for Organizer / leave for others). Components: `tournament-client.tsx` (details, copy code, leave/delete), `roster.tsx` (add/edit/remove players, team + captain assignment, free up a claimed spot), `teams.tsx` (team cards and team form). Writes go through the browser Supabase client and rely on RLS; helpers (validation, handicaps, team colors, role labels) live in `packages/shared/src/tournament.ts`
- Join flows (`/join` for guests, `join-form.tsx` on home) show the "Are you on the roster?" picker (`spot-picker.tsx`) when the tournament has unclaimed spots
- The tournament page passes only display fields to client components: no join code for Participants, no account ids (`isSelf` / `hasJoined` booleans instead)
- Same Supabase calls as mobile; shared helpers (`errorMessage`, `normalizeJoinCode`, `formatDateRange`, …) live in `packages/shared/src/auth.ts`
- `next.config.js` has `transpilePackages: ["@repo/shared"]` (workspace package ships TS source); `@/*` path alias maps to `apps/web/`

### Running & testing locally
- **Web:** `cd apps/web && npm run dev` → http://localhost:3000 (marketing site; the app is at http://localhost:3000/app). Checks: `npm run check-types` and `npm run lint` in `apps/web`.
- **Mobile on an iPhone (Expo Go):** install Expo Go from the App Store; sign in to the same (free) Expo account in Expo Go and on the Mac (`npx expo login`; Expo Go refuses to open the project otherwise); phone and Mac on the same Wi-Fi; `cd apps/mobile && npx expo start` (or `--tunnel` if the QR code won't connect); scan the QR code with the iPhone camera. Type check: `npx tsc --noEmit -p .` in `apps/mobile` (mobile has no lint step, see Backlog). There's no Xcode on the main dev machine, so no local iOS simulator; the Expo Claude Code plugin's `eas-simulator` skill (cloud simulator, needs an Expo account) is an alternative.
- **Test account:** log in with the seeded dev account **organizer.test@example.com** and its password (the owner has it; Claude can set a new one with SQL: `update auth.users set encrypted_password = extensions.crypt('<new>', extensions.gen_salt('bf')) where email = 'organizer.test@example.com'`). Never write the password into the repo.
- **New sign-ups in dev** work (*Confirm email* is off). If it's turned back on, sign-up shows "Check your email" and, until SMTP exists, no email arrives. Delete throwaway test users afterwards so the dev database only holds the test account.
- **Automated tests (CI):** `.github/workflows/ci.yml` runs on every PR and on pushes to `main`:
  - **checks:** Expo route typegen (`npm run typegen -w mobile`), `turbo run check-types lint test`, and the web production build
  - **e2e:** `supabase start` runs a throwaway local Supabase (database + Auth + API), the web app is built against it, and Playwright (`apps/web/e2e/`) clicks through the landing page, sign-up / log-in / log-out, creating a trip, roster, teams and captains, guest join with roster-spot claiming, the confirm dialog, and guest restrictions. Failed runs upload the Playwright report and traces as an artifact
  - **database:** `supabase db start` applies every migration in `supabase/migrations/` to a throwaway local Postgres 17, then `supabase test db` runs the pgTAP tests in `supabase/tests/database/` (who can see/change what: RLS, `join_tournament` / `unlink_member` / preview / open spots, guard triggers). Nothing touches the dev project
- **Running tests locally:** `npm test` (Vitest unit tests in `packages/shared/src/*.test.ts`); `npx turbo run check-types lint test` for everything CI's first job does. Database tests locally need Docker running: `npx supabase db start && npx supabase test db`. Browser tests locally (never against the hosted dev project: they create accounts and trips; two guards refuse to run if the env or the build points at a hosted Supabase): `npx supabase start`, then build with the local values **on the command line** (don't edit `.env.local`): `NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321 NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<publishable key from npx supabase status> npm run build -w web`, then run the tests the same way: `NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321 npm run test:e2e -w web`. Rebuild normally (`npm run build -w web`) before using the web app against the dev project again. `supabase/config.jsonc` is the local stack's config (created by `supabase init`; not used by the hosted project)
- **Writing tests:** new shared helpers get Vitest tests next to them; every migration that changes RLS, RPCs or triggers gets matching pgTAP tests (log in as a fake user by setting `request.jwt.claims` and `set local role authenticated`, see `permissions.test.sql`)
- **Manual checks beyond CI:** one-off scripts against the dev project (sign in as the test account or throwaway guests) still help for auth flows CI can't cover yet; clean up throwaway users afterwards so the dev database only holds the test account.
- **Database changes:** apply with the Supabase MCP `apply_migration`, then save the same SQL to `supabase/migrations/<version>_<name>.sql` using the version `list_migrations` reports, and regenerate `packages/shared/src/database.types.ts` (Supabase MCP `generate_typescript_types`).

### Costs (checked 2027-01-01)
Everything in use today is free. Re-check this table whenever a service or plan is added.

| Service | Cost now | Notes / limits |
|---|---|---|
| GitHub (repo, PRs, ruleset "Protect Main") | Free | The repo is **public**. Rulesets are free only on public repos; making the repo private on the free plan would switch the ruleset off |
| GitHub Actions (CI) | Free | Unlimited minutes for public repos (a private repo on the free plan gets 2,000 min/month) |
| Test tooling (Vitest, pgTAP, Supabase CLI local stack, Playwright) | Free | Open source; the test database runs in Docker on GitHub's runners, not on Supabase |
| Supabase dev project (`rpdliltsxmmuleziwxwe`) | Free plan | 500 MB database, 50k monthly active users; a free project pauses after ~1 week of no activity (unpause in the dashboard) |
| Expo Go (phone testing) | Free | |
| Fonts: Libre Caslon Text, Inter, JetBrains Mono | Free | Open licenses (OFL); a licenses/credits screen is in the Backlog |

**Expected later costs (only when we choose to take that step):**
- Apple Developer Program — $99/yr (App Store, TestFlight, Sign in with Apple)
- Domain name — ~$10–20/yr
- Web hosting (Vercel) — free Hobby tier to start; Pro ($20/mo per member) if commercial use or limits require it
- Email sending — Gmail SMTP free for dev; Resend free tier, then paid by volume
- Expo EAS builds/updates — free tier; paid plans for more builds
- Supabase — likely Pro (~$25/mo) for the separate production project (no pausing, backups, leaked-password protection)
- Google Cloud OAuth client — free

### Agents & review gates
- `.claude/agents/security-privacy.md` — security/privacy/legal reviewer; runs before every code PR (see CLAUDE.md "Review gates")
- `.claude/agents/brand-guardian.md` — brand reviewer for user-facing changes now; marketing strategy later
- Brand source of truth: `docs/BRAND.md` (direction set: positioning, personality, palette; name, voice, typefaces, logo still TBD)

### Supabase
- Preferred backend — one of the developers has prior experience with it
- Will use: PostgreSQL, Auth, Realtime (for live scoring), Storage, Edge Functions
- Project: `GolfTripPlanner` (ref `rpdliltsxmmuleziwxwe`, us-east-2, free plan) — https://rpdliltsxmmuleziwxwe.supabase.co
- Clients: `apps/web/lib/supabase/{client,server}.ts` (`@supabase/ssr`), `apps/mobile/lib/supabase.ts` (`@supabase/supabase-js` + `expo-sqlite` session storage)
- Env: copy each app's `.env.example` to `.env.local` (publishable key only — never the secret key in app code)
- Single project for now; add a separate prod project before launch

### Key Data Model Considerations
- Everything scoped to a tournament (users belong to tournaments, scores belong to tournaments, etc.)
- Users can belong to multiple tournaments
- Guest participants need a path to claim their data when they create an account later
- Roles are per-tournament (a user can be Organizer in one tournament, Participant in another)

### Database Schema (core — `supabase/migrations/`)
| Table | Purpose |
|---|---|
| `profiles` | One per auth user (incl. guests); auto-created on sign-up from OAuth name/avatar |
| `tournaments` | Only `name` required (defaults to "Untitled tournament"); dates/location optional; unique 6-char `join_code`; `created_by` = Organizer, immutable |
| `teams` | Ryder Cup sides within a tournament (name, color, sort order) |
| `itinerary_items` | A trip's events: `kind` (tee_time/dinner/travel/event), title, `day`, optional `start_time`/`end_time` (local time, no zone), location, notes. Members read; Organizer/Admins write; can't move between trips |
| `tee_time_players` | Optional tee groups: (item, member, `group_no`). Same-trip members only, tee times only, one group per player; cleared if the item stops being a tee time. Saved atomically with `rpc('set_tee_time_groups', { p_item_id, p_groups })` (security invoker; JSON array of arrays of member ids) |
| `tournament_members` | Person ↔ tournament: `role` (organizer/admin/participant), team, captain flag, handicap. `user_id` may be null = roster placeholder added before the person signs up |

- **RLS:** members see only their tournaments and fellow members' profiles; Organizer/Admins edit tournament, teams and members; exactly one Organizer, who can't be demoted or removed; only the Organizer deletes a tournament; guests can't create tournaments; anyone can leave.
- **Joining:** `rpc('join_tournament', { p_join_code, p_display_name? })` — case-insensitive, idempotent, works for guests. Admins cannot attach other people's accounts directly.
- **Preview:** `rpc('tournament_preview', { p_join_code })` — callable signed-out; returns only name/dates/location so the app can show "Join <name>?" and reject bad codes before creating a guest account.
- **Roster spots:** `rpc('tournament_open_spots', { p_join_code })` (callable signed-out) lists unclaimed placeholders (id + name). `join_tournament(..., p_member_id)` claims one; it's race-safe and existing members never claim a second spot. `rpc('unlink_member', { p_member_id })` (Organizer/Admin) turns a claimed spot back into a placeholder. Only participant rows can be claimed; rows without an account can't be Admins, and an Admin whose account is deleted drops to participant.
- **Teams:** up to 8 per tournament (the trigger raises `check_violation`; it used `P0004`, which PL/pgSQL can't catch, until 2027-01-01); colors are hex codes from `TEAM_COLORS` (brand palette) in `packages/shared`. One captain per team (unique index); a member without a team can't be captain (a trigger clears the flag, including when a team is deleted).
- **Handicaps** are stored as numbers from -10 to 54; a "plus" handicap like +2.1 is stored as -2.1 (`parseHandicap` / `formatHandicap` in `packages/shared`).
- **Types:** generated into `packages/shared/src/database.types.ts`; both Supabase clients are typed with `Database`. Regenerate after every migration.
- **Workflow:** each migration is a file in `supabase/migrations/<version>_<name>.sql` matching the version recorded in the database.
- **Not yet built:** claiming a roster placeholder when that person joins; scoring tables (on hold until jrnrc-score.org code is obtained); chat, finances, polls.

---

## 4. Existing Assets

### jrnrc-score.org
- Live scoring website built by project collaborator
- Ryder Cup-style scoring: Team A vs Team B, Day 1 and Day 2, Hole View, live leaderboard, admin functionality, highlight alerts
- This is the source of truth for the scoring feature
- Code will be brought into the monorepo — review before designing scoring architecture
- Status: **on hold** — code not yet obtained. Scoring schema and features are deliberately left blank until it is; everything else proceeds without it.

---

## 5. Business Model (TBD)

- Target audience is budget-conscious — no expensive subscriptions
- Likely model: free for participants, small one-time fee (~$10–$30) paid by the organizer to create a tournament
- Nothing finalized

---

## 6. Open Questions

- [ ] Review jrnrc-score.org code and determine integration approach
- [ ] Finalize pricing model
- [ ] App name / branding — working name **The Annual** (placeholder, not final; needs trademark clearance). Direction in `docs/BRAND.md`. Avoid "Ryder".
- [ ] Android support timeline
- [ ] Whether Admins can create forms/polls or only Organizers
- [x] **Trip vs. tournament** → **a trip is the same thing as a tournament, renamed.** One group outing = one trip; roster, teams, join code, and later the itinerary and scoring all belong to it. The UI says "trip"; the code and database still say `tournament` for now (see Backlog). (Decided 2027-01-01)
- [x] How a joining user claims a roster placeholder → **the joiner picks their name** from the open spots after entering the join code ("Are you on the roster?" / "I'm not listed"). Their account links to that row, keeping handicap, team and captain flag. Organizer/Admins can unlink a wrong pick, which turns the spot back into a placeholder. (Decided 2026-12-31)

---

## 7. What's Been Built

- [x] Turborepo monorepo scaffolded
- [x] `apps/web` — Next.js 16 + TypeScript (default Turborepo starter)
- [x] `apps/mobile` — Expo blank TypeScript template
- [x] `packages/shared` — shared types (UserRole, Tournament)
- [x] GitHub repo live
- [x] Supabase project created and wired into web + mobile clients
- [x] Authentication — mobile: email + password, forgot password, guest join, guest → account (Expo Router, protected routes)
- [x] Authentication — web: email + password, forgot password (/auth/confirm), guest join, guest → account (proxy session refresh, server-rendered home)
- [ ] Authentication — Google/Apple
- [x] Database schema — core (profiles, tournaments, teams, members, join codes, RLS)
- [ ] Database schema — scoring, chat, finances, polls
- [x] Tournament setup — web: create, view, edit details, delete / leave
- [x] Tournament setup — web: roster management (add placeholders, edit name/handicap, make Admin, remove) and claiming roster spots on join
- [x] Tournament setup — web: teams (add/rename/recolor/delete, assign players, one captain per team, average handicap)
- [x] Tournament setup — mobile: create/edit/delete/leave, roster, teams, claiming roster spots on join (mirrors the web)
- [x] Itinerary v1 — web + mobile (2027-01-01)

---

## 8. Backlog

Deferred work we've agreed to come back to. Check items off (or delete them) as they're done; add new ones as they come up.

### Setup / accounts (needs the project owner)
- [x] Supabase Auth: **Confirm email off** for dev (done 2027-01-01; sign-up and guest → account verified end to end)
- [x] Supabase Auth: **Minimum password length 8** (done 2027-01-01; the server now rejects shorter passwords with `weak_password`)
- [ ] **Email delivery** (needed for *Forgot password*, and for confirmation emails at launch). Supabase's built-in sender only delivers to team members and can't edit templates on this project. Fix (free): connect custom SMTP — Gmail SMTP for dev (app password, ~500/day), Resend + own domain before launch. Then: set the **Site URL** (the web app's address) and change the *Reset password* template link to `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/app/reset-password` (and the *Confirm sign up* link to `…&type=email&next=/app` when confirmation is turned on)
- [ ] **Turn Confirm email back on before launch** (so nobody can sign up with someone else's email). Guest → account upgrade then needs a confirmation step (`updateUser({ email })` sends a link; set the password after) — update both apps' create-account screens
- [ ] **Manual linking** — enable in Supabase Auth (needed to upgrade a guest to Google/Apple)
- [ ] **Google OAuth client** — create in Google Cloud, add to Supabase
- [ ] **Apple Developer account** ($99/yr; needed for Sign in with Apple and the App Store)
- [ ] **Separate production Supabase project** before launch (current one is dev)

### Testing deferred until email delivery works
We skipped email delivery for now and test with a seeded dev account, **organizer.test@example.com** ("Test Organizer"), created directly in the dev database, which logs in with a password. Once real email delivery is set up, test:
- [ ] Forgot password end to end on web and mobile: request → email arrives → link opens `/auth/confirm` → `/app/reset-password` → new password works on both apps; expired/used links land on "Ask for a new one"
- [ ] With Confirm email on: sign-up → "Check your email" → link → confirmed → log in; guest → account with confirmation
- [ ] Rate limits on sign-up, log-in and reset behave
- [ ] Everything built while using the seeded account (tournament create/edit, roster, teams) with a real email account
- [ ] Delete the seeded test account (dev project only; never copy it to production)

### Features
- [x] Web sign-in (guest join; session refresh proxy)
- [x] Email + password sign-up / log-in / forgot password on web and mobile (replaced email codes, 2027-01-01)
- [ ] Google / Apple sign-in on mobile and web
- [x] Guest → full account upgrade with email + password (web `/create-account`, mobile `(app)/create-account`)
- [ ] Guest → account with Google/Apple (`linkIdentity`, needs *Manual linking*)
- [ ] Guest whose email already has an account: today they're told to log in, and their guest trips stay with the guest user. Later: move their memberships across after logging in (see Supabase "Link an anonymous user to an existing account")
- [x] Claim a roster placeholder when that person joins (web)
- [x] Mobile join screens: roster picker (`tournament_open_spots` + `join_tournament(p_member_id)`)
- [ ] Display-name editing for email users (currently only asked when joining)
- [ ] Scoring — **on hold** until jrnrc-score.org code is obtained
- [x] **Rename "tournament" → "trip" in the UI** (web + mobile copy)
- [ ] Optional: rename "tournament" → "trip" in code, routes (`/tournaments/...` shows in web URLs) and the database. Until then, UI "trip" = code `tournament`
- [x] **Marketing website + web app under `/app`** (see Platforms)
- [x] Web app pages (`/app`) match the mobile app's look: invitation-style trip header with the join-code strip (Copy), roster marks (serif-capital roles, circled C, italic status, handicap column), scorecard-style team cards, home card style, mono join code inputs. Shared classes at the end of `apps/web/app/globals.css`. Wide desktop layout: `AppHeader` top bar (`app/app/app-header.tsx`), `.app-main` (max 1168px), home = invitation header + ruled trip register (`.trip-list`/`.trip-row`) + join section (`.join-strip`); trip page two columns (`.trip-top`, `.trip-grid`) from 960px, single column below
- [ ] Marketing site follow-ups: real app screenshots once the iPhone app is further along; App Store button when listed; pricing section once decided; Open Graph image for link previews
- [ ] Privacy policy and terms links in the marketing site footer before launch (App Store, CCPA)
- [ ] Blog on the website (decide tooling: Markdown files in the repo vs a CMS)
- [x] **Itinerary v1:** tee times (optional groups), dinners, travel, other events; web page + mobile tab; RLS + pgTAP + e2e tests
- [ ] **Itinerary sharing** (next): share a day or the whole trip outside the app as a clean image with the logo (and as text)
- [ ] **Faster player and team entry** (web + mobile): paste a list of names (optional handicap per line); on a team, "Add players" from a checklist, or pick the team while adding
- [ ] Clone a tournament for next year (roster, teams, handicaps); CSV roster import; organizer "see what players see" preview (ideas from the Hoofr recon)
- [ ] Writes blocked by RLS look like success: an update/delete that matches 0 rows (e.g. someone lost Admin while the screen was open) returns no error, so web and mobile say "saved". Add `.select('id')` to those writes and show "You no longer have permission to change this" when nothing comes back
- [ ] Atomic captain handover: a `set_team_captain(p_member_id)` RPC (security invoker) instead of the UI's two updates, so a failed second write can't leave a team without a captain
- [x] Styled confirm dialog on web (`apps/web/app/confirm-dialog.tsx`, `useConfirm()`), replacing `window.confirm`
- [ ] Dark mode (web + mobile): light only for now
- [ ] App icon and splash screen: still Expo defaults (white/blue splash before the ivory app). Until the monogram exists, use ivory `#F7F3EA` with the text logo in green serif (set it in `app.json` via the `expo-splash-screen` config)

### Security, privacy & legal (pre-launch — flagged by the `security-privacy` agent's checklist)
- [ ] **In-app account deletion** (App Store rule 5.1.1(v) for any app with account creation). Accounts can now be created in the app (email + password), so this must ship before the App Store submission
- [ ] CAPTCHA/Turnstile on sign-up, log-in and password reset (not just guest sign-in): Supabase's per-IP rate limits are the only defense against automated sign-ups and password guessing today
- [ ] Leaked password protection in Supabase Auth (Pro plan) before launch
- [ ] *Secure password change* in Supabase Auth (asks for a fresh log-in before changing the password), or only allow `/reset-password` for sessions that came from a recovery link. Today any signed-in session can set a new password
- [ ] Account enumeration: sign-up ("already an account") and guest → account (`email_exists`) reveal whether an email is registered. Accept for dev; before launch rely on CAPTCHA + rate limits, or make the upgrade message generic
- [ ] Privacy policy / App Privacy label: we now collect name + email for accounts (passwords are hashed by Supabase, never in our tables); list the email provider as a processor once SMTP exists
- [ ] **Sign in with Apple** whenever Google sign-in ships on iOS (App Store rule 4.8)
- [ ] **Privacy policy + terms of service** (needed for App Store, CCPA/CPRA; lawyer review)
- [ ] **App Store privacy "nutrition label"** matching actual data collection
- [ ] Age gate / terms acceptance so we don't knowingly collect data from under-13s (COPPA)
- [ ] **Rotate join code**: Organizer/Admin RPC `rotate_join_code(tournament_id)` (security definer, `is_tournament_admin` check), and only let `join_code` change through it. Today a removed member can rejoin with the old code. Consider a ban flag so `join_tournament` refuses removed users, and hiding `join_code` from Participants at the database level (the UI already hides it)
- [ ] Rate limiting on `join_tournament`, `tournament_preview` and `tournament_open_spots` (one per-IP / per-user limit for all three; open spots shows roster names to anyone with a join code)
- [ ] Security headers (CSP, frame-ancestors, Referrer-Policy) in `apps/web/next.config.mjs`
- [ ] Ownerless tournaments: if the Organizer deletes their account, `created_by` goes null and nobody can delete the tournament. Decide: hand it to an Admin, or delete it. Ties into in-app account deletion. An Organizer row whose account is deleted must never become claimable (guarded today: only participant rows can be claimed; a deleted Admin drops to participant)
- [ ] Privacy policy should cover tournament notes (free text) and location, and include them in account/tournament deletion. Also disclose that Organizers enter other people's names and handicaps before those people join, and that unclaimed names are shown to anyone with the join code
- [ ] Security headers on web (CSP, frame-ancestors, Referrer-Policy). Fonts are self-hosted by `next/font`, so `font-src 'self'` is enough
- [ ] Licenses/acknowledgements screen (web + app) with the OFL attribution for the bundled fonts (Libre Caslon Text, Inter)
- [x] Upgrade Next.js to 16.5.3 (16.3.8 had critical advisories: image-optimizer RCE, Server Actions DoS). Done 2027-01-01
- [ ] Review the remaining 3 moderate `npm audit` findings (minimatch via `@expo/fingerprint`; build-time only)
- [ ] Payments: use Stripe/Apple Pay (never store cards); get advice before the app ever holds or moves money between users

### Tech debt / hardening
- [ ] Mobile linting: `eslint-config-expo` crashes on the repo-wide TypeScript 7, so mobile has no lint step
- [ ] Anonymous sign-in abuse protection (CAPTCHA/Turnstile) and periodic cleanup of stale anonymous users
- [ ] Run the mobile app on a simulator/device as part of checks (no Xcode on the main dev machine yet; Expo Go on an iPhone works for manual testing)
- [x] `apps/web/AGENTS.md` and `apps/web/CLAUDE.md` (Next.js agent notes written by `next dev`): committed (decided 2027-01-01). `next dev` may rewrite them after Next upgrades; commit those changes too. Keep `experimental.agentFeedback` off (it would send reports to Vercel)
- [x] Automated tests, part 1: CI with type checks, lint, web build, Vitest unit tests and pgTAP database permission tests
- [x] Automated tests, part 2: Playwright browser tests for the web flows against the local Supabase stack
- [ ] More browser tests as features land (forgot password once email exists, leave/delete trip, free up a spot, guest → account)
- [ ] Mobile lint and tests (lint blocked on the TypeScript 7 issue above); mobile UI tests later (e.g. Maestro)
- [x] Require the CI checks to pass before merging: ruleset "Protect Main" on `main` (PR required, 0 approvals, all three CI checks required — type checks/lint/tests/build, database permission tests, browser tests — no force pushes/deletion; repository admins can bypass). Set up 2027-01-01
- [ ] Pin GitHub Actions to commit SHAs (version in a comment) and add Dependabot for `github-actions` and npm. Keep the CI workflow secret-free and never use `pull_request_target`
- [ ] Keep `supabase/config.jsonc` (local test stack) Auth settings in step with the hosted project; never `supabase config push` from it (see `supabase/README.md`)
