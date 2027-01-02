# Brand Guide

> Source of truth for how the product looks, sounds and is positioned. The `brand-guardian` agent checks every user-facing change against this file. Sections marked **TBD** are waiting on decisions — fill them in rather than letting code set the precedent. Sections marked **Direction** are agreed in spirit but not final.

**The core principle:** *the product organizes the experience; the brand is about the experience itself.* The app handles the practical details. The brand should bring to mind the anticipation of the trip, the friendships, the competition and the tradition of getting together every year. A golfer who sees it should think "whoever made this understands golf trips", not "this is tournament software".

**The look in one line (decided 2027-01-01):** *traditional golf, modern tech.* A heritage golf brand (the clubhouse, the scorecard, the invitation) with the precision and polish of a modern software company. See §5 "The look".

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

- **Personality:** *elegant tradition meets the modern social game* — and, visually, *traditional golf, modern tech*. Premium but approachable · traditional but not dated · sophisticated but not stuffy · precise and data-savvy · social and fun · competitive · organized and polished · timeless, not trendy.
- **Reference points:** traditional private golf clubs, heritage golf culture, classic tournament invitations and scorecards, premium travel and boutique hospitality, modern golf lifestyle brands — **plus** modern product/software sites for structure and polish (the owner pointed to sandcastles.ai and nolana.com as inspiration for the tech side: monospace labels, dark product heroes, glass panels, live product demos; we take the feel, not the look).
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
| Spot | A roster name nobody has claimed yet ("pick your spot", "Free up this spot"); status line "Hasn't joined yet" (set in italic on the roster) | Placeholder (in UI) |
| Team | One side of the competition | Squad, group |
| Captain | One per team, chosen by the Organizer or an Admin | Leader |
| Event | One entry on the itinerary (a tee time, dinner, travel, anything else) | Never for the trip itself |
| Group | Who tees off together in one tee time ("Group 1"); not a team. Keep "pairing" for match-play matchups later | Foursome (in UI), team |

*(Current UI follows this table; confirm or change.)* Player, Spot, Team and Captain were added from brand reviews and match the current UI, but haven't been confirmed by the owner yet.
- **Role names (decided 2027-01-01):** lowercase in sentences ("ask your organizer", "only the organizer and admins can…"); capitalized only as labels and badges ("Organizer · Join code ABC234", "Admin").
- **Open (humor):** the example team name "e.g. The Hackers" was flagged as the right kind of light, self-deprecating golf humor (aimed at your own team or golf, never at a person). Use it as the reference when the humor rule is written. **Decided (2027-01-01):** the thing a group creates and joins is a **trip** in the UI (one outing = one trip). "Invitational" can still appear in a trip's name ("the 2027 Invitational") but isn't what the app calls it.

## 5. Visual identity

- **Logo (Direction):** a strong, elegant wordmark, plus a secondary monogram or crest. Subtle golf or travel references at most. **No golf ball and flag.** Must work on merchandise, tournament materials and screens.
- **Text logo for now (decided 2027-01-01):** "The Annual" set in the heading serif (Libre Caslon Text, regular): small (uppercase, wide letter spacing) in ivory at the top of the deep green mobile welcome screen; small caps-style (uppercase, wide letter spacing) above the title on web log-in, create-account and join pages and on the app home. On the website it sits in the nav. Replace it when the real wordmark exists.
- **App icon:** TBD (likely the monogram/crest)
- **Colors:** muted, traditional, sophisticated. No bright golf greens or generic sports-app colors. Tech comes from structure and type, not from neon or SaaS gradients.

  | Name | Hex | Notes |
  |---|---|---|
  | Clubhouse green | `#173C32` | Primary. Text on ivory 9.3:1 |
  | Warm ivory | `#E9E1D1` | Surface (cards, panels); the page background is the lighter `#F7F3EA` |
  | Midnight navy | `#263448` | Secondary. Text on ivory 9.7:1 |
  | Burgundy | `#812F35` | Accent. Text on ivory 6.8:1 |
  | Saddle brown | `#9A7651` | Accent for decoration only. 3.2:1 on ivory, so only for large text (18pt+) or non-text details |
  | Muted stone | `#A8A18F` | Borders/dividers only. 2.0:1 on ivory, never for text |
  | Deep green | `#0F2A23` | Dark sections (website hero, CTA, footer; future scoreboards). Ivory text 13.8:1 |
  | Clubhouse gold | `#C9A45C` | Glows and small monospace labels on deep green only (6.5:1). Never on light backgrounds (2.1:1) |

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
  | Corner radius | `6px` | Buttons, inputs, chips and cards on web and app (the confirm dialog and deep green header panels 8px; score boxes 2px). Printed, not bubbly |
- **Typography (decided 2027-01-01):** three faces, each with one job. All free Google Fonts (`next/font/google` on web, `@expo-google-fonts/*` + `expo-font` on mobile).
  - **Libre Caslon Text** — the heritage voice: the brand name, headings, editorial moments. *Regular* for large display headlines (website hero and section titles, the app's welcome headline and trip name — any display title 28pt+); *bold* for app section headings. Green on light backgrounds, ivory on deep green.
  - **Inter** — the interface: body text, buttons, navigation, forms.
  - **JetBrains Mono** — numbers only: scores, points, handicaps, join codes (and dates on the trip header). Never labels, words or paragraphs. **One named exception:** match-play status strings are the score itself, so "2 up thru 13", "AS thru 9" and "3&2" are set in mono (on marketing surfaces, prefer "All square" over "AS" in prose). Web via `next/font/google`; mobile via `@expo-google-fonts/jetbrains-mono` (regular and medium).
- **Imagery / illustration style:** show the product, not stock golfers: app screens and device mockups, scoreboards, scorecards, invitations. No stock photography of people golfing, no clip-art golf icons. Photography style for later campaigns: TBD (travel, the group, the course at golden hour).
- **The look: traditional golf, modern tech (decided 2027-01-01).** Set by the marketing site (`apps/web/app/page.tsx`, `apps/web/app/_landing/`), which is the reference implementation.
  - **The heritage half:** the palette above, Libre Caslon headlines, warm ivory, generous space, restraint, and golf's own language (holes, sessions, four-ball, "thru 11", captains, the cup).
  - **The tech half:** precision, not code styling. Clear structure (grids, ruled rows, numbered lists, exact alignment), glass panels on deep green, live-feeling data, subtle purposeful motion, and monospace **for numbers only**.
  - **Revised 2027-01-01 (owner: it looked "a little Claude-ish", the pills stood out):** the modern side should feel like a *printed scorecard and tournament board*, not a developer tool. No pill badges, no `//` code labels, no zero-padded counts; words are set in serif capitals or italic, numbers in mono.
  - **Signature moves** (use them; they make it ours):
    - **Invitation labels:** letter-spaced Libre Caslon capitals after a short fine rule (`—— THE PROBLEM`, `—— FOR THE GROUP THAT GOES EVERY YEAR`); gold on deep green, muted on ivory
    - **Scorecard numbering:** a small-caps "HOLE" over a serif numeral for steps; "Nº 1" for features; "1." for FAQs
    - The **scoreboard** as the hero motif: team match play, serif labels and team names, mono scores in **square-cornered** boxes like a hand-operated tournament board, team color bars, "2 up thru 13"
    - **Deep green sections** with a faint grid and a soft gold glow; frosted-glass panels on top
    - **Printed cards:** small corner radii (2–8px), fine rules, a double rule across the top of feature cards
    - **Truthful status in type, not pills:** *Available* in green serif capitals, *Coming soon* / *Preview* in serif italic
    - **Roster marks:** roles in green serif capitals (ORGANIZER, ADMIN), captain as a circled **C** (like a scorecard's birdie circle), "*Hasn't joined yet*" in muted serif italic; handicaps in a right-aligned mono column (the small-caps "PLAYER / HCP" header is on team cards only; roster rows carry Edit buttons in that area)
    - Two-sentence problem headlines: "The trip lives in six group chats. The details live nowhere."
  - **Motion:** slow, purposeful and tied to data (a score updating, a match finishing). No bouncing, no parallax for its own sake. Everything stops for *prefers-reduced-motion*.
  - **Never:** purple/blue SaaS gradients, neon, glowing "AI" effects, pill badges, `//` or other code/terminal styling, zero-padded counts, stock golfer photos, golf ball and flag icons, or anything claiming a feature is live when it isn't.
  - **Where it applies:**
    - **Website:** fully, as built.
    - **App (decided 2027-01-01):** clubhouse-first (ivory pages, serif headings, Inter), with tech accents where the data lives:
      - the **welcome screen** is the app's hero: deep green, small ivory wordmark, gold invitation label, large ivory serif headline, ivory buttons
      - the **trip header** is a printed invitation on the ivory page, **no box** (owner, 2027-01-01: a dark green card "really stands out and doesn't flow"): muted invitation label ("THE TRIP · ORGANIZER"), the trip name large in green Libre Caslon, then the dates in mono and the location in plain text on separate lines; for the organizer and admins a **ticket-stub strip** between fine rules with a small "JOIN CODE" label, the code in large mono and a "Share" link
      - **deep green is for moments, not everyday screens:** the welcome screen now, the live scoreboard later
      - **JetBrains Mono for numbers only:** join codes (shown and typed), handicaps, dates in the trip header
      - **roster rows:** role in serif capitals, circled **C** for captain, team name, "*Hasn't joined yet*" in italic, handicap right-aligned in mono
      - **team cards:** italic summary ("4 players · average handicap 11.2") over a mini scorecard: ruled rows, "PLAYER / HCP" small-caps header, mono handicap column
      - the home screen's trip cards show the dates in mono (or "*Dates to come*") and the place on separate lines, the role in serif capitals (Participant included, as a "your role" hint) and, for the organizer and admins only, "*Join code* ABC234"
    - **Itinerary (decided 2027-01-01):** a printed schedule: serif day headings ("Saturday, Apr 10") over fine rules; each row has the time in mono (a tee-sheet column on the left on web), the event type in green serif capitals (TEE TIME, DINNER, TRAVEL, OTHER EVENT), the name in serif, the place muted; tee groups as "GROUP 1  Ann, Bob". Missing pieces in italic: "*Time to come*", "*Groups to come*". In the app it's a **bottom tab** inside the trip with text-only serif-capital labels (TRIP · ITINERARY, no icons, ivory bar, green when selected); on web, **Overview · Itinerary** tabs in serif capitals under the trip header, the current one underlined in green. **The trip header (label, name, dates, place) is the same on every trip tab**; the join-code strip and *Edit details* live on Overview / the Trip tab only
    - **Web app (`/app`, decided 2027-01-01):** the same trip header, join-code strip, roster marks, scorecard team cards and home cards as the phone app, in the same order (header, code strip, then *Edit details*). The strip's action is **Copy** on web (desktops have no share sheet) and **Share** in the app. Web sizes are in px and scale with browser zoom, which is enough on web
    - **The web app must feel like a website, not a phone (owner, 2027-01-01):** a full-width ivory top bar (wordmark, Your trips, Log out) and a wide page (max ~1120px). On laptops: home = an invitation header ("WELCOME BACK", large serif greeting, *Create a trip* on the right), then trips as a **ruled register** (one full-width row per trip: name + role, dates in mono + place, join code, ›), then a "Join a trip" section (explanation left, form right); trip page = invitation header left with the join-code strip and Edit on the right, then roster (main column) left and teams right. Below 960px everything stacks in the phone app's order. Log-in, sign-up and join forms stay narrow and centered. The top bar stays **ivory** (calmer than the marketing site's deep green band, and it matches the invitation header); the current page is marked in green with a fine underline, never a pill. *Direction:* when Chat, Money and Scoring arrive they become trip-level tabs under the invitation header, and the global bar stays "Your trips / Log out"
      - live scoring and leaderboards, when built, use the website's scoreboard look (deep green, team color bars, mono scores)
    - **Marketing and merch:** the heritage half leads (wordmark, crest, palette); mono labels as a secondary detail.
  - **Focus rings:** clubhouse green on light backgrounds, gold on deep green.
  - **Button outlines on deep green** use ivory at 45% (~3:1, like every other control); the fainter 16% line is for dividers only.
  - **Accessibility of the tech voice (web + app):**
    - Capitalized labels are *styled* uppercase (CSS `text-transform` / RN `textTransform`), not typed in capitals, so screen readers read words, not letters. This applies to everything a screen reader can reach (decorative, `aria-hidden` illustrations are exempt).
    - "Nº" is visual only: screen readers get "Number 1".
    - **Missing details:** where everyone sees it, say "*Dates to come*" (italic); on the trip page the organizer and admins get "No dates or location yet." as a nudge to edit.
    - A link that wraps a whole row (the web trip register) is named by the trip; role, dates, place and code are read after it as its description.
    - Short visible action labels ("Share", "Edit") are fine when the context makes them clear, but always carry a full accessible name ("Share join code", "Edit Mike D.").
    - Decorative rules and `·` separators are hidden from or softened for screen readers (the app reads " · " as a pause).
    - Abbreviations (**HCP** column header, the circled **C**) are allowed **only as table headers and marks**, never in sentences, onboarding or marketing copy, and always get a spelled-out accessible label ("handicap 12.4", "captain").
    - Minimum size for small-caps labels and marks: **11–12px/pt**, and they scale with the user's text size (cap extreme scaling so rows don't break).
- **Dark mode:** not now (decided 2027-01-01): light mode only. Backlog item in PROJECT.md.

## 6. Marketing

- **Brand ambition:** a timeless lifestyle brand built around bringing people together for memorable trips and competitions, starting with golf. Something people are proud to wear on a hat or put on a golf bag.
- **Channels:** TBD
- **Key messages:** see taglines in §2
- **Campaigns:** TBD (future — owned by the `brand-guardian` agent's strategy role)

## 7. How we're working through this

Decide one thing at a time. Don't lock the name early. Rough order: name → voice → typefaces → logo/icon → final palette and UI tokens. Then screen the finalist names (trademark, domain, app stores).
