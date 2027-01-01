import { Body, Button, Card, CardTitle, Heading } from './ui';

export type OpenSpot = { member_id: string; display_name: string };

/** "Are you on the roster?": lets a joiner claim the roster spot their organizer added. */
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
    <>
      <Heading>Are you on the roster?</Heading>
      <Body muted>Your organizer added these names. Pick yours to keep your handicap and team.</Body>
      {spots.map((spot) => (
        <Card
          key={spot.member_id}
          onPress={() => onPick(spot)}
          disabled={disabled}
          accessibilityLabel={`I'm ${spot.display_name}`}>
          <CardTitle>{spot.display_name}</CardTitle>
        </Card>
      ))}
      <Button title="I'm not listed" variant="secondary" onPress={onNotListed} disabled={disabled} />
    </>
  );
}
