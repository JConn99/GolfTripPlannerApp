# Competitor recon: Hoofr

> Sources: public App Store listing, the app's support page and privacy policy (researched 2027-01-01). Nobody on our side has used the app hands-on yet. Facts below are as Hoofr describes itself; the "Ideas for us" section is our own thinking. **Take inspiration from the functionality; don't copy its look, wording or assets.**

## Snapshot

| | |
|---|---|
| Tagline | "The Ultimate Golf Trip Planner" (App Store category: Travel) |
| Platform | iPhone only (iOS 17+), English |
| Maker | Solo independent developer |
| Price | Free; no in-app purchases, subscription or ads shown |
| Traction | 5.0★ from 22 ratings (Jan 2027) |
| Launched | v1.0 on 2026-04-29; ~12 releases in 4.5 months (latest 1.8, 2026-09-17) |
| Stack (from privacy policy) | Sign in with Apple, Google Firebase (Firestore, Auth, Analytics), Open-Meteo weather |

**Origin story:** built by someone who runs a 16-person trip every year and used to make an 8-page PDF itinerary. One reviewer says it's set up the way you'd organize a trip in your own group spreadsheet. **Positioning:** replace group texts, lost details and forgotten payments.

## Features

**Trip setup and joining**
- Create a trip (dates, location, roster); the host shares a **6-digit code** (later an invite link to the app) and members see updates in real time
- Sign in with Apple only
- **Co-hosts** and ownership transfer; a **guest view** lets the host preview what members see
- Tap and hold a trip card to **clone** (reuse last year's trip), archive, leave or delete
- A sample trip for new users

**Itinerary**
- Tee times with player groups (default 10-minute intervals), dinners, activities, travel
- Past days collapse
- **Share a daily summary, or the whole itinerary as one image**, with people who aren't on the app
- Addresses open in Google Maps
- Tap and hold to clone an itinerary item

**Lodging**
- Photos, check-in/out dates and times, amenities, directions
- **Wi-Fi name/password, door codes**
- **Room assignments per player**

**Travel**
- Flight info per player, with airport codes

**Roster, teams and competition**
- Handicaps (the privacy policy also mentions a GHIN number), contact details (members can hide theirs)
- **CSV import** of players
- Teams ("who plays against whom"), **Ryder Cup records and points**, leaderboard with teams, side-game points
- Privacy policy mentions "scoring links", which suggests scoring may live outside the app

**Money**
- Who owes what and who has paid: individual payments, set amounts, a collection progress bar, choice of currency
- The listing says you can link a **Splitwise or Venmo** group for shared expenses
- Hosts can **hide the payment tile from guests**

**Communication**
- Group chat with reactions ("see who reacted") and unread badges
- Push notifications: host is told when players join; members get trip updates; host can message the group

**Extras**
- Weather: forecast plus an hourly view, with a **"good golf weather" indicator**; °F/°C
- **Media tab**: hosts post videos or articles for the group before the trip

## What users say (4 visible reviews, all 5★)
- **Loved:** one place for the itinerary instead of screenshots and texts; payment tracking as you go; handicaps, teams and side-game points make the Ryder Cup matches feel "a little more official"; the weather note; the media tab; easy navigation
- **Asked for:** better notifications; **trip templates** (the developer replied that cloning exists and templates are being considered)

## Gaps and weaknesses (as far as we can tell from outside)
- **iPhone only, no web.** Organizers doing admin on a laptop and Android friends are left out
- **Sign in with Apple only.** There's no guest access, so everyone needs an account to join
- **Scoring looks thin or external.** There are records, points and a leaderboard, but no sign of live hole-by-hole match scoring (our jrnrc-score.org core)
- **Money is tracking only.** There's no expense splitting beyond linking Splitwise/Venmo, and no view of the organizer's overall position (collected vs. spent vs. outstanding)
- No polls or forms for dates, captain votes or questionnaires
- No accessibility features declared on the listing
- Solo developer, free with no revenue model: longevity is a risk, and that's an argument for switching to us
- The privacy policy doesn't mention the Splitwise/Venmo links

## How we compare

| Area | Hoofr | Us today | Us planned (PROJECT.md) |
|---|---|---|---|
| Platforms | iPhone | iOS app + web | same |
| Joining | Apple ID + 6-digit code | Email code or **guest**, 6-character join code, roster-spot claiming | + Google/Apple |
| Roster/teams | Handicaps, CSV import, teams, records | Handicaps, teams, captains, Admins, players added before they join | — |
| Scoring | Points/leaderboard | — | **Live Ryder Cup scoring** (differentiator) |
| Itinerary/lodging/travel | Strong | — | "Trip logistics" (MVP #5) |
| Money | Tracking + Splitwise/Venmo link | — | Full financial dashboard, organizer-only (MVP #4) |
| Chat | Yes | — | Group chat + announcements (MVP #3) |
| Polls/forms | No | — | Yes (MVP #6) |
| Price | Free | — | Small one-time organizer fee (TBD) |

## Owner's takeaways (2027-01-01)
- **Most wanted: the itinerary.** Specific events (tee times, dinner reservations, other events) and the ability to share it, with our logo once we have one
- **Differentiate on live scoring**
- **Fast player and team entry**: Hoofr makes adding players and putting them on teams really easy
- **Weather: not now**, maybe far in the future

## Ideas for us (inspiration, not copying)

High value and cheap to add given what we've built:
1. **Clone a tournament** for next year (roster, teams, handicaps carried over). The top user request there, and it fits "The Annual"
2. **CSV import** for the roster
3. **Guest/member preview** for the organizer ("see what players see")
4. **Share as image / share a daily summary** for people not on the app: a natural growth loop, and it matches the outbound-copy rule still open in BRAND.md

For trip logistics (MVP #5):
5. Lodging card with **Wi-Fi, door codes and room assignments**; flight info per player; tee-time groups with sensible default intervals
6. **"Good golf weather"** indicator on each day

For money (MVP #4):
7. A **collection progress bar**, and per-person amounts with a currency setting. Let the organizer hide money from participants (we already planned organizer-only)

For chat (MVP #3):
8. Reactions, unread badges, and a push when someone joins

Where we should stay different:
- **Live scoring** is our core and Hoofr's weak spot
- **Web for organizers**, plus **guest access** and Android later
- **Polls/forms**, and a full picture of the money, not just tracking

## Next steps for recon
- [ ] **Hands-on:** install Hoofr on an iPhone and walk through it (with iPhone Mirroring and computer use, Claude can take screen-by-screen notes of flows: create trip → invite → itinerary → payments → teams)
- [ ] Read the full review list on the App Store
- [ ] Quick look at other group golf-trip apps that came up: Golf-Trip (golf-trip.app), BTT Golf, Round Trip Golf, Ultimate Golf Trip App; Golf Genius and ForeLeft! are already named in PROJECT.md
