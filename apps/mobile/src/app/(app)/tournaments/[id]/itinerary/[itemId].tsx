import { router, useLocalSearchParams } from 'expo-router';
import { tripDays } from '@repo/shared';
import { ItineraryForm } from '@/components/itinerary-form';
import { BackLink, Body, ErrorText, Loading, Screen, Title } from '@/components/ui';
import { useItinerary } from '@/lib/itinerary';

export default function EditItineraryItem() {
  const { id, itemId } = useLocalSearchParams<{ id: string; itemId: string }>();
  const { data, error } = useItinerary(id);
  const item = data?.entries.find((e) => e.id === itemId);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

  return (
    <Screen>
      <BackLink title="Itinerary" />
      <Title>Edit event</Title>
      {data && (!item || !data.canManage) ? (
        <Body muted>{!item ? 'This event is no longer on the itinerary.' : 'Only the organizer and admins can change the itinerary.'}</Body>
      ) : data && item ? (
        // key: start fresh if a different event loads into this screen.
        <ItineraryForm
          key={item.id}
          tournamentId={id}
          roster={data.roster}
          defaultDay={tripDays(data.trip.start_date, data.trip.end_date)[0] ?? item.day}
          item={item}
          onDone={back}
        />
      ) : error ? (
        <ErrorText>{error}</ErrorText>
      ) : (
        <Loading />
      )}
    </Screen>
  );
}
