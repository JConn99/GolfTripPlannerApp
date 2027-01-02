import { router, useLocalSearchParams } from 'expo-router';
import { tripDays } from '@repo/shared';
import { ItineraryForm } from '@/components/itinerary-form';
import { BackLink, Body, ErrorText, Loading, Screen, Title } from '@/components/ui';
import { useItinerary } from '@/lib/itinerary';

export default function NewItineraryItem() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, error } = useItinerary(id);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

  return (
    <Screen>
      <BackLink title="Itinerary" />
      <Title>Add to the itinerary</Title>
      {data && !data.canManage ? (
        <Body muted>Only the organizer and admins can change the itinerary.</Body>
      ) : data ? (
        <ItineraryForm
          tournamentId={id}
          roster={data.roster}
          defaultDay={tripDays(data.trip.start_date, data.trip.end_date)[0] ?? ''}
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
