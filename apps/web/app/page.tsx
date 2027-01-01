import Link from "next/link";
import { Scoreboard } from "./_landing/scoreboard";
import styles from "./_landing/landing.module.css";

// The public marketing site's home page (BRAND.md §5 "Website feel": heritage brand, modern product site).
// The web app itself lives under /app.

const STEPS = [
  {
    title: "Create the trip",
    body: "Give it a name. Dates, the course and the details can come later, when you know them.",
  },
  {
    title: "Build the roster",
    body: "Add the group with their handicaps before anyone signs up. Make a friend an admin to help out.",
  },
  {
    title: "Pick the teams",
    body: "Split the group into sides, choose captains and colors, and see each team's average handicap.",
  },
  {
    title: "Share the join code",
    body: "Everyone joins with a six-character code and picks their name off the roster. No account needed.",
  },
];

const FEATURES: { label: string; title: string; body: string; soon?: boolean }[] = [
  { label: "ROSTER", title: "Everyone in one list", body: "Names, handicaps and who's joined, set up before the group arrives." },
  { label: "TEAMS", title: "Sides and captains", body: "Up to eight teams, each with a captain, a color and an average handicap." },
  { label: "GUESTS", title: "No account required", body: "Friends join with the code. They can make an account later and keep everything." },
  { label: "SCORING", title: "Live team match play", body: "Four-ball, alternate shot, scrambles and singles, with a leaderboard that updates as you play.", soon: true },
  { label: "ITINERARY", title: "Tee times to dinner", body: "Every tee time, reservation and plan in one schedule you can share.", soon: true },
  { label: "CHAT", title: "Out of the group text", body: "Announcements and banter in one place, next to the trip they're about.", soon: true },
  { label: "MONEY", title: "Who owes what", body: "Track what's been paid and what's outstanding. Only the organizer and admins see it.", soon: true },
];

const FAQS = [
  {
    q: "Do my friends need to create an account?",
    a: "No. They join with the trip's join code as a guest and pick their name from the roster. If they want to use it on another device later, they can create an account and keep everything.",
  },
  {
    q: "Can I set everything up before people join?",
    a: "Yes. Add the whole roster with handicaps, make the teams and pick captains first. When someone joins, they choose their name and take that spot.",
  },
  {
    q: "What formats will live scoring support?",
    a: "Team match play: four-ball, alternate shot, scrambles and singles. Live scoring is coming.",
  },
  {
    q: "Is there a phone app?",
    a: "An iPhone app is on the way. Until it's in the App Store, everything works here on the web.",
  },
  {
    q: "Who can see our trip?",
    a: "The people on it. Anyone with the join code sees a short preview (the trip name, dates and open spots) so they can join. Only the organizer and admins can edit the trip, roster and teams.",
  },
];

export default function HomePage() {
  return (
    <div className={styles.site}>
      <a href="#main" className={styles.skip}>
        Skip to content
      </a>
      <header className={styles.nav}>
        <div className={styles.navInner}>
          <Link href="/" className={styles.logo}>
            The Annual
          </Link>
          <nav aria-label="Main" className={styles.navLinks}>
            <a href="#how">How it works</a>
            <a href="#features">Features</a>
            <a href="#faq">FAQ</a>
          </nav>
          <div className={styles.navActions}>
            <Link href="/app/sign-in" className={styles.navLogin}>
              Log in
            </Link>
            <Link href="/app/sign-up" className={styles.btnLight}>
              Create an account
            </Link>
          </div>
        </div>
      </header>

      <main id="main">
        <section className={styles.hero}>
          <div className={styles.heroInner}>
            <div className={styles.heroCopy}>
              <p className={styles.eyebrowDark}>For the group that goes every year</p>
              <h1 className={styles.heroTitle}>Your golf trip, organized.</h1>
              <p className={styles.heroSub}>
                Plan the trip, set the teams and follow the scores, all in one place. Built for the friend who always ends
                up doing everything.
              </p>
              <div className={styles.heroCtas}>
                <Link href="/app/sign-up" className={styles.btnLight}>
                  Create an account
                </Link>
                <Link href="/app/join" className={styles.btnGhost}>
                  Join a trip
                </Link>
              </div>
              <p className={styles.heroNote}>Got a join code from your organizer? Joining is free, no account needed.</p>
            </div>
            <Scoreboard />
          </div>
        </section>

        <section className={styles.section} aria-labelledby="problem-title">
          <div className={styles.inner}>
            <p className={styles.eyebrow}>The problem</p>
            <h2 id="problem-title" className={styles.h2}>
              The trip lives in six group chats. The details live nowhere.
            </h2>
            <div className={styles.compare}>
              <div className={styles.before}>
                <span className={styles.compareLabel}>Before</span>
                <ul>
                  <li>A group text that scrolls past the tee times</li>
                  <li>A spreadsheet only the organizer can find</li>
                  <li>Teams decided by whoever replied first</li>
                  <li>Scores on a napkin, settled at dinner</li>
                  <li>&ldquo;Who still owes for the house?&rdquo;</li>
                </ul>
              </div>
              <div className={styles.after}>
                <span className={styles.compareLabelDark}>With The Annual</span>
                <p className={styles.afterBig}>One place.</p>
                <p className={styles.afterText}>
                  The roster, the teams and the plan, where everyone can see them. The organizer sets it up once; the
                  group just shows up.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section id="how" className={`${styles.section} ${styles.sectionAlt}`} aria-labelledby="how-title">
          <div className={`${styles.inner} ${styles.howGrid}`}>
            <div>
              <p className={styles.eyebrow}>How it works</p>
              <h2 id="how-title" className={styles.h2}>
                Set it up in the time it takes to book the tee times.
              </h2>
              <ol className={styles.steps}>
                {STEPS.map((step, i) => (
                  <li key={step.title} className={styles.step}>
                    {/* Like a scorecard's hole header: a small-caps label over a serif numeral. */}
                    <span className={styles.stepNum}>
                      <span className={styles.stepHole}>Hole</span>
                      <span className={styles.stepFigure}>{i + 1}</span>
                    </span>
                    <div>
                      <h3 className={styles.h3}>{step.title}</h3>
                      <p className={styles.muted}>{step.body}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
            <PhoneMockup />
          </div>
        </section>

        <section id="features" className={styles.section} aria-labelledby="features-title">
          <div className={styles.inner}>
            <p className={styles.eyebrow}>What&apos;s inside</p>
            <h2 id="features-title" className={styles.h2}>
              Everything the trip needs. Nothing it doesn&apos;t.
            </h2>
            <ul className={styles.features}>
              {FEATURES.map((f, i) => (
                <li key={f.label} className={styles.feature}>
                  <div className={styles.featureTop}>
                    <span className={styles.featureLabel}>
                      <span className={styles.featureNo} aria-hidden="true">
                        Nº {i + 1}
                      </span>
                      <span className="visually-hidden">Number {i + 1}: </span> {f.label.toLowerCase()}
                    </span>
                    <span className={f.soon ? styles.statusSoon : styles.statusLive}>{f.soon ? "Coming soon" : "Available"}</span>
                  </div>
                  <h3 className={styles.h3}>{f.title}</h3>
                  <p className={styles.muted}>{f.body}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="faq" className={`${styles.section} ${styles.sectionAlt}`} aria-labelledby="faq-title">
          <div className={`${styles.inner} ${styles.narrow}`}>
            <p className={styles.eyebrow}>Questions</p>
            <h2 id="faq-title" className={styles.h2}>
              Questions, answered.
            </h2>
            <div className={styles.faq}>
              {FAQS.map((item, i) => (
                <details key={item.q} className={styles.faqItem}>
                  <summary>
                    <span className={styles.faqNum}>{i + 1}.</span>
                    <span className={styles.faqQ}>{item.q}</span>
                    <span className={styles.faqIcon} aria-hidden="true" />
                  </summary>
                  <p className={styles.muted}>{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className={styles.cta} aria-labelledby="cta-title">
          <div className={styles.ctaInner}>
            <h2 id="cta-title" className={styles.ctaTitle}>
              Start this year&apos;s trip.
            </h2>
            <p className={styles.heroSub}>Set up the roster and teams tonight. Send the join code in the group chat tomorrow.</p>
            <div className={styles.heroCtas}>
              <Link href="/app/sign-up" className={styles.btnLight}>
                Create an account
              </Link>
              <Link href="/app/sign-in" className={styles.btnGhost}>
                Log in
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <span className={styles.logo}>The Annual</span>
          <nav aria-label="Footer" className={styles.footerLinks}>
            <a href="#how">How it works</a>
            <a href="#features">Features</a>
            <a href="#faq">FAQ</a>
            <Link href="/app/sign-up">Create an account</Link>
            <Link href="/app/sign-in">Log in</Link>
            <Link href="/app/join">Join a trip</Link>
          </nav>
          <span className={styles.footerNote}>© {new Date().getFullYear()} The Annual · Early access</span>
        </div>
      </footer>
    </div>
  );
}

/** A drawn phone showing the app's trip screen, standing in for screenshots until the app ships. */
function PhoneMockup() {
  const players: { name: string; role?: string; captain?: boolean; pending?: boolean; team: string; hcp: string }[] = [
    { name: "Connor B.", role: "Organizer", team: "The Hackers", hcp: "8.4" },
    { name: "Mike D.", captain: true, team: "The Hackers", hcp: "12.1" },
    { name: "Dan R.", captain: true, team: "The Mulligans", hcp: "6.9" },
    { name: "Chris L.", team: "The Mulligans", hcp: "15.3" },
    { name: "Joe S.", pending: true, team: "The Hackers", hcp: "18.0" },
  ];
  return (
    <div className={styles.phone} aria-hidden="true">
      <div className={styles.phoneScreen}>
        <div className={styles.phoneHero}>
          <span className={styles.phoneEyebrow}>The trip · Organizer</span>
          <span className={styles.phoneTitle}>The 2027 Invitational</span>
          <span className={styles.phoneMono}>Apr 10 – Apr 13</span>
          <span className={styles.phoneMeta}>Myrtle Beach, SC</span>
        </div>
        <div className={styles.phoneCode}>
          <span>
            <span className={styles.phoneCodeLabel}>Join code</span>
            <span className={styles.phoneCodeValue}>RZY6T7</span>
          </span>
          <span className={styles.phoneShare}>Share</span>
        </div>
        <span className={styles.phoneHeading}>
          Roster <span className={styles.phoneCount}>12</span>
        </span>
        {players.map((p) => (
          <span key={p.name} className={styles.phoneRow}>
            <span className={styles.phoneRowMain}>
              <span className={styles.phoneName}>{p.name}</span>
              <span className={styles.phoneRowMeta}>
                {p.role && <span className={styles.phoneRole}>{p.role}</span>}
                {p.captain && <span className={styles.phoneCaptain}>C</span>}
                <span>{p.team}</span>
                {p.pending && <em className={styles.phonePending}>Hasn&apos;t joined yet</em>}
              </span>
            </span>
            <span className={styles.phoneHcp}>{p.hcp}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
