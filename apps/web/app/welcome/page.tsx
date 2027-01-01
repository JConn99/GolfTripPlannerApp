import Link from "next/link";

export default function WelcomePage() {
  return (
    <main className="page">
      <div className="panel">
        <h1 className="wordmark">The Annual</h1>
        <p className="tagline">Your golf trip, organized.</p>
        <p className="muted">Plan the trip, set the teams and follow the scores, all in one place.</p>
        <div className="spacer" />
        <Link href="/sign-up" className="button">
          Create an account
        </Link>
        <Link href="/sign-in" className="button secondary">
          Log in
        </Link>
        <p className="muted">Got a join code from your organizer?</p>
        <Link href="/join" className="button link">
          Join a trip as a guest
        </Link>
      </div>
    </main>
  );
}
