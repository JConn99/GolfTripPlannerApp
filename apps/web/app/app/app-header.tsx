import Link from "next/link";
import { SignOutButton } from "./sign-out-button";

/** Full-width top bar for the signed-in web app: wordmark, your trips, log out. */
export function AppHeader({ isGuest, current }: { isGuest: boolean; current?: "trips" }) {
  return (
    <header className="app-bar">
      <div className="app-bar-inner">
        <Link href="/app" className="app-bar-logo">
          The Annual
        </Link>
        <nav aria-label="App" className="app-bar-nav">
          <Link href="/app" aria-current={current === "trips" ? "page" : undefined}>
            Your trips
          </Link>
        </nav>
        <SignOutButton isGuest={isGuest} compact />
      </div>
    </header>
  );
}
