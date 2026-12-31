"use client";

export type OpenSpot = { member_id: string; display_name: string };

/** "Are you one of these?": lets a joiner claim the roster spot their organizer added. */
export function SpotPicker({
  spots,
  disabled,
  onPick,
  onNotListed,
}: {
  spots: OpenSpot[];
  disabled: boolean;
  onPick: (spot: OpenSpot) => void;
  onNotListed: () => void;
}) {
  return (
    <div className="stack">
      <h2>Are you on the roster?</h2>
      <p className="muted">Your organizer added these names. Pick yours to keep your handicap and team.</p>
      <ul className="list">
        {spots.map((spot) => (
          <li key={spot.member_id}>
            <button
              type="button"
              className="list-button"
              disabled={disabled}
              onClick={() => onPick(spot)}
            >
              {spot.display_name}
            </button>
          </li>
        ))}
      </ul>
      <button type="button" className="button secondary" disabled={disabled} onClick={onNotListed}>
        I&apos;m not listed
      </button>
    </div>
  );
}
