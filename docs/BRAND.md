# Brand Guide

> Source of truth for how the product looks, sounds and is positioned. The `brand-guardian` agent checks every user-facing change against this file. Sections marked **TBD** are waiting on decisions — fill them in rather than letting code set the precedent. Sections marked **Direction** are agreed in spirit but not final.

**The core principle:** *the product organizes the experience; the brand is about the experience itself.* The app handles the practical details. The brand should bring to mind the anticipation of the trip, the friendships, the competition and the tradition of getting together every year. A golfer who sees it should think "whoever made this understands golf trips", not "this is tournament software".

---

## 1. Name

- **Working name:** **The Annual** (placeholder, may change). Used in the app UI since 2027-01-01: the web page title, the text logo on sign-in, join and home, the mobile app name (`app.json`) and the share message.
- **Final name:** TBD, parked for now. Don't settle on one too early.
- **Why The Annual leads:** It captures the yearly tradition, isn't tied to golf, sounds like an event rather than an app, and works on merchandise. Trademark risk: it's a common phrase, so it may be hard to register or protect (see below).
- **Other favorites:** The Weekend, The Occasion, The Gathering, Elsewhere, The Pursuit.
- **Also considered:** The Tradition, The Reunion, The Outing, The Fellowship, The Assembly, The Getaway, The Collective; Outpost, Commonplace, Good Company, Fieldwork, The Circuit, Offscript, The Social, The Long Weekend.
- **Possible naming system (Direction):** the brand is the umbrella (e.g. *The Annual*), and each group's competition is its **Invitational** (e.g. "the 2027 Invitational"). This keeps the brand broader than golf while keeping traditional tournament language inside the product.
- **Naming criteria:**
  - One or two real words. Not invented, not awkward mash-ups, not generic software names.
  - Doesn't need to say "golf". Golf is what the group does, not what the brand has to be called. The name should be able to grow beyond golf.
  - Suggests some mix of tradition, travel, competition, getting together and friendship.
  - Sounds like an established brand, or an event people look forward to.
  - Works on an app icon, a golf hat, merchandise, a tournament invitation and a website.
- **Screening, once we have finalists:** preliminary U.S. trademark check (Class 9 apps, 42 SaaS, 41 sports events/competitions, 25 apparel), domain availability, and App Store / Google Play name conflicts. A trademark attorney does a full clearance search before we commit. Check THE ANNUAL first, before adding generic words to make it more distinctive.
- **Constraints:** avoid third-party marks. No "Ryder" or "Ryder Cup" in the product name, store listing or marketing (trademark concern noted in PROJECT.md). Describe the format generically: "Ryder Cup-style" only in descriptive copy if cleared, otherwise "team match play".

## 2. Positioning

- **Who it's for:** informal friend groups who take an annual golf trip and play a team competition. Not golf clubs, businesses or tournament pros.
- **The buyer:** the organizer — the one person who ends up doing everything.
- **What we are:** the organization behind the annual golf trip. We provide the roadmap and the tools (dates, logistics, roster and teams, pairings, group chat, money, live scoring and leaderboards).
- **What we're not:** a concierge or travel agent. We don't book hotels, flights or tee times. Copy should say everything is *organized*, never suggest that *we* handle every detail personally.
- **The promise:** one place for the organizer to coordinate everything, and one place for everyone else to see what's happening.
- **Welcome line (decided 2027-01-01):** **"Your golf trip, organized."** leads the website hero and the mobile welcome screen (serif), with "Plan the trip, set the teams and follow the scores, all in one place." beneath it. It says "golf" because the name doesn't. (The owner preferred it without "properly".)
- **Taglines (Direction, not final):** "The organization behind the annual golf trip." · "Your golf trip, organized." · "Make a weekend of it." · "Every detail. Every round." · "The planning, the pairings, the competition, the tradition."
- **Versus competitors** (Golf Genius, ForeLeft!, Hoofr): simpler, more social, better looking; built for friends, not enterprises. Should never look like generic tournament-management software.
- **Price stance:** budget-friendly; free for participants, small one-time organizer fee (not final). **Premium feel, approachable price.** The brand looks like a private club; the price doesn't.

## 3. Personality & voice

- **Personality (Direction):** *elegant tradition meets the modern social game.* Premium but approachable · traditional but not dated · sophisticated but not stuffy · social and fun · competitive · organized and polished · timeless, not trendy.
- **Reference points:** traditional private golf clubs, heritage golf culture, premium travel brands, boutique hospitality, modern golf lifestyle brands, classic tournament invitations and scorecards.
- **Voice:** TBD. Likely: confident and warm, like a well-run clubhouse. Polished, not formal.
- **Account screens and error messages (decided 2027-01-01):** plain and warm, second person, short, no humor. Say what happened and what to do next ("Wrong email or password.", "There's already an account with that email. Log in instead."). Never blame the user.
- **Humor:** TBD. How much trash talk / golf humor is on-brand
- **We say / we don't say:** TBD

## 4. Glossary (product vocabulary)

| Use | Meaning | Avoid |
|---|---|---|
| Trip | One group outing and everything in it: roster, teams, itinerary, competition (the code calls it a "tournament") | Tournament, event (in UI) |
| Organizer | Person who created the trip | Owner, host |
| Admin | Helper with full access, assigned by the Organizer | Moderator |
| Participant | A player on the trip | User, member (in UI) |
| Guest | A participant without a full account. Standard explanation: "Guest access only works on this phone" (web: "in this browser") | Anonymous |
| Join code | The 6-character code to join a trip | Invite code, tournament code, PIN |
| Log in / Log out | Getting into and out of an account ("Log in", "Logging out…") | Sign in, sign out (except platform-required labels like "Sign in with Apple" / "Continue with Google") |
| Create an account | Making a new account (headings and entry points; the submit button may say "Create account") | Sign up, register |

| Player | Everyday UI word for someone on the roster ("Add a player") | (Participant is only the role name) |
| Spot | A roster name nobody has claimed yet ("pick your spot", "Free up this spot"); status line "Hasn't joined yet" | Placeholder (in UI) |
| Team | One side of the competition | Squad, group |
| Captain | One per team, chosen by the Organizer or an Admin | Leader |

*(Current UI follows this table; confirm or change.)* Player, Spot, Team and Captain were added from brand reviews and match the current UI, but haven't been confirmed by the owner yet.
- **Role names (decided 2027-01-01):** lowercase in sentences ("ask your organizer", "only the organizer and admins can…"); capitalized only as labels and badges ("Organizer · Join code ABC234", "Admin").
- **Open (humor):** the example team name "e.g. The Hackers" was flagged as the right kind of light, self-deprecating golf humor (aimed at your own team or golf, never at a person). Use it as the reference when the humor rule is written. **Decided (2027-01-01):** the thing a group creates and joins is a **trip** in the UI (one outing = one trip). "Invitational" can still appear in a trip's name ("the 2027 Invitational") but isn't what the app calls it.

## 5. Visual identity

- **Logo (Direction):** a strong, elegant wordmark, plus a secondary monogram or crest. Subtle golf or travel references at most. **No golf ball and flag.** Must work on merchandise, tournament materials and screens.
- **Text logo for now (decided 2027-01-01):** "The Annual" set in the heading serif (Libre Caslon Text, regular): large on the mobile welcome screen; small caps-style (uppercase, wide letter spacing) above the title on web log-in, create-account and join pages and on the app home. On the website it sits in the nav. Replace it when the real wordmark exists.
- **App icon:** TBD (likely the monogram/crest)
- **Colors (Direction):** muted, traditional, sophisticated. No bright golf greens or generic sports-app colors.

  | Name | Hex | Notes |
  |---|---|---|
  | Clubhouse green | `#173C32` | Primary. Text on ivory 9.3:1 |
  | Warm ivory | `#E9E1D1` | Surface (cards, panels); the page background is the lighter `#F7F3EA` |
  | Midnight navy | `#263448` | Secondary. Text on ivory 9.7:1 |
  | Burgundy | `#812F35` | Accent. Text on ivory 6.8:1 |
  | Saddle brown | `#9A7651` | Accent for decoration only. 3.2:1 on ivory, so only for large text (18pt+) or non-text details |
  | Muted stone | `#A8A18F` | Borders/dividers only. 2.0:1 on ivory, never for text |

  **Team colors** (team stripes and badges; `TEAM_COLORS` in `packages/shared/src/tournament.ts`), in default order: Midnight navy `#263448`, Burgundy `#812F35`, Clubhouse green `#173C32`, Lake blue `#3E6E96`, Old gold `#8C6D1F`. New teams take the first unused color, so two-team events default to navy vs burgundy. Every team color must be at least 3:1 against the background. Saddle brown isn't a team color: it's too close to the gold.

  **UI tokens (decided 2027-01-01)**, in `apps/web/app/globals.css` and `apps/mobile/src/components/ui.tsx` (keep them in step). Contrast is against the page / against cards:

  | Token | Hex | Use |
  |---|---|---|
  | Background | `#F7F3EA` | Page: a lighter warm ivory, easier to read than full brand ivory |
  | Surface | `#E9E1D1` | Cards and panels (brand warm ivory); hover `#DED4C0` |
  | Primary | `#173C32` | Buttons, links, headings (clubhouse green); pressed `#0E2720`; text on it `#F7F3EA` |
  | Text | `#1E1F1C` | Body text (15.0:1 / 12.7:1) |
  | Muted text | `#625B4E` | Secondary text (6.1:1 / 5.2:1) |
  | Input border | `#857D6C` | Form control outlines (3.7:1 / 3.1:1, meets the 3:1 rule for controls); inputs are filled `#FFFDF8` |
  | Divider | `#A8A18F` | Muted stone: dividers only |
  | Danger | `#B3261E` | Errors and destructive buttons (5.9:1 / 5.0:1): a brighter red, so it isn't confused with the burgundy accent; pressed `#8F1E18`; text on it white |
- **Typography (decided 2027-01-01):** **Libre Caslon Text** (serif; bold for headings, regular for the text logo) for the brand name, headings and editorial moments; **Inter** (sans) for the interface, navigation and data (scores, tables). Both are free Google Fonts: `next/font/google` on web, `@expo-google-fonts/*` + `expo-font` on mobile (work in Expo Go). Headings are clubhouse green; body text is near-black.
- **Imagery / illustration style:** TBD. Think invitations, scorecards, travel.
- **Website feel (decided 2027-01-01): heritage brand, modern product site.** The marketing website blends the clubhouse identity with a techy product feel: same palette and Libre Caslon headings, plus crisp spacious layouts, device mockups of the app, a live-looking scoreboard demo, subtle motion, and a monospace face (**JetBrains Mono**) for scores, data and small labels (`// THE PROBLEM`, `HOLE 01`). Dark sections use the deepest green `#0F2A23` with a faint grid and a soft gold glow; their headings are ivory. **Gold `#C9A45C`** is for glows and for small mono labels on `#0F2A23` only (6.5:1); never on light backgrounds (2.1:1), and never as a focus ring there (light sections use clubhouse green). **Website display headlines** (hero, section titles) use Libre Caslon *regular*; app headings stay bold. Premium golf brand meets modern software company, never generic SaaS. The app itself keeps the clubhouse look.
- **Dark mode:** not now (decided 2027-01-01): light mode only. Backlog item in PROJECT.md.

## 6. Marketing

- **Brand ambition:** a timeless lifestyle brand built around bringing people together for memorable trips and competitions, starting with golf. Something people are proud to wear on a hat or put on a golf bag.
- **Channels:** TBD
- **Key messages:** see taglines in §2
- **Campaigns:** TBD (future — owned by the `brand-guardian` agent's strategy role)

## 7. How we're working through this

Decide one thing at a time. Don't lock the name early. Rough order: name → voice → typefaces → logo/icon → final palette and UI tokens. Then screen the finalist names (trademark, domain, app stores).
