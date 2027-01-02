import Link from "next/link";

/** Trip-level tabs under the header: Overview · Itinerary (BRAND.md: trip sections are tabs, not top-bar items). */
export function TripTabs({ tripId, current }: { tripId: string; current: "overview" | "itinerary" }) {
  const tabs = [
    { key: "overview", label: "Overview", href: `/app/tournaments/${tripId}` },
    { key: "itinerary", label: "Itinerary", href: `/app/tournaments/${tripId}/itinerary` },
  ] as const;
  return (
    <nav aria-label="Trip sections" className="trip-tabs">
      {tabs.map((t) => (
        <Link key={t.key} href={t.href} aria-current={current === t.key ? "page" : undefined}>
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
