import { router, useLocalSearchParams } from 'expo-router';
import { TournamentForm } from '@/components/tournament-form';
import { BackLink, Body, ErrorText, Loading, Screen, Title } from '@/components/ui';
import { useTournament } from '@/lib/tournament';

export default function EditTournamentScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, notFound, error } = useTournament(id);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

  return (
    <Screen>
      <BackLink />
      <Title>Edit details</Title>
      {notFound || (data && !data.canManage) ? (
        <Body muted>Only the organizer and admins can edit this tournament.</Body>
      ) : data ? (
        <>
          <Body muted>{data.tournament.name}</Body>
          <TournamentForm mode="edit" tournament={data.tournament} onDone={back} />
        </>
      ) : error ? (
        <ErrorText>{error}</ErrorText>
      ) : (
        <Loading />
      )}
    </Screen>
  );
}
