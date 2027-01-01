import { router, useLocalSearchParams } from 'expo-router';
import { TeamForm } from '@/components/team-form';
import { BackLink, ErrorText, Loading, Screen, Title } from '@/components/ui';
import { useTournament } from '@/lib/tournament';

export default function NewTeamScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, error } = useTournament(id);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

  return (
    <Screen>
      <BackLink />
      <Title>Add a team</Title>
      {data ? (
        <TeamForm tournamentId={id} sortOrder={data.teams.length} usedColors={data.teams.map((t) => t.color)} onDone={back} />
      ) : error ? (
        <ErrorText>{error}</ErrorText>
      ) : (
        <Loading />
      )}
    </Screen>
  );
}
