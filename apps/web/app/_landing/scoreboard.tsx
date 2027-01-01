"use client";

import { useEffect, useState } from "react";
import styles from "./landing.module.css";

// A made-up team match play board that plays itself, to show what live scoring will feel like.
// Live scoring isn't built yet, so the card is labelled "Preview".

type Match = { format: string; a: string; b: string; thru: number; diff: number; done: boolean };

const TEAMS = {
  a: { name: "The Hackers", color: "#263448" }, // midnight navy
  b: { name: "The Mulligans", color: "#812F35" }, // burgundy
};

/** Points already banked from earlier sessions. */
const BANKED = { a: 6.5, b: 5.5 };

const START: Match[] = [
  { format: "Four-ball", a: "Connor & Mike", b: "Dan & Chris", thru: 11, diff: 1, done: false },
  { format: "Four-ball", a: "Joe & Tyler", b: "Sam & Nate", thru: 9, diff: 0, done: false },
  { format: "Alt shot", a: "Ben & Luke", b: "Ryan & Matt", thru: 13, diff: -2, done: false },
  { format: "Alt shot", a: "Pat & Kevin", b: "Drew & Evan", thru: 7, diff: 1, done: false },
];

/** Someone has won once they're up by more holes than are left. */
function isDone(thru: number, diff: number) {
  return thru >= 18 || Math.abs(diff) > 18 - thru;
}

function status(m: Match): string {
  const lead = Math.abs(m.diff);
  if (m.done) {
    if (lead === 0) return "Halved";
    const left = 18 - m.thru;
    return left > 0 ? `${lead}&${left}` : `${lead} up`;
  }
  return lead === 0 ? `AS thru ${m.thru}` : `${lead} up thru ${m.thru}`;
}

function points(matches: Match[]) {
  let a = BANKED.a;
  let b = BANKED.b;
  for (const m of matches) {
    if (!m.done) continue;
    if (m.diff > 0) a += 1;
    else if (m.diff < 0) b += 1;
    else {
      a += 0.5;
      b += 0.5;
    }
  }
  return { a, b };
}

function fmt(n: number) {
  const whole = Math.floor(n);
  return n % 1 ? `${whole}½` : String(whole);
}

export function Scoreboard() {
  // Same first render on server and client; random play starts after hydration.
  const [matches, setMatches] = useState(START);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => {
      setMatches((current) => {
        const live = current.map((m, i) => (m.done ? -1 : i)).filter((i) => i >= 0);
        if (live.length === 0) return START; // round over: start again
        const i = live[Math.floor(Math.random() * live.length)];
        return current.map((m, j) => {
          if (j !== i) return m;
          const thru = m.thru + 1;
          const swing = [-1, 0, 0, 1][Math.floor(Math.random() * 4)] ?? 0;
          const diff = m.diff + swing;
          return { ...m, thru, diff, done: isDone(thru, diff) };
        });
      });
    }, 2200);
    return () => window.clearInterval(id);
  }, []);

  const total = points(matches);

  return (
    <figure className={styles.board} aria-label="Example scoreboard: a preview of live scoring">
      <div className={styles.boardHead}>
        <span className={styles.mono}>SATURDAY · SESSION 3</span>
        <span className={styles.preview}>
          <span className={styles.liveDot} aria-hidden="true" /> Preview
        </span>
      </div>

      <div className={styles.totals}>
        <div className={styles.team}>
          <span className={styles.teamBar} style={{ background: TEAMS.a.color }} aria-hidden="true" />
          <span className={styles.teamName}>{TEAMS.a.name}</span>
          <span className={styles.teamPoints}>{fmt(total.a)}</span>
        </div>
        <div className={styles.team}>
          <span className={styles.teamBar} style={{ background: TEAMS.b.color }} aria-hidden="true" />
          <span className={styles.teamName}>{TEAMS.b.name}</span>
          <span className={styles.teamPoints}>{fmt(total.b)}</span>
        </div>
      </div>

      <ul className={styles.matches}>
        {matches.map((m) => {
          const leader = m.diff > 0 ? TEAMS.a : m.diff < 0 ? TEAMS.b : null;
          return (
            <li key={m.a} className={styles.match}>
              <span className={styles.matchFormat}>{m.format}</span>
              <span className={styles.matchPlayers}>
                <span className={m.diff > 0 ? styles.leading : undefined}>{m.a}</span>
                <span className={styles.vs}>vs</span>
                <span className={m.diff < 0 ? styles.leading : undefined}>{m.b}</span>
              </span>
              <span
                className={styles.matchStatus}
                style={leader ? { borderColor: leader.color, background: `${leader.color}59` } : undefined}
              >
                {status(m)}
              </span>
            </li>
          );
        })}
      </ul>
      <figcaption className={styles.boardFoot}>First to 8½ takes the cup.</figcaption>
    </figure>
  );
}
