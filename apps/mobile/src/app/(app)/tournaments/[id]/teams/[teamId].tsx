import { router, useLocalSearchParams } from 'expo-router';
import { TeamForm } from '@/components/team-form';
import { BackLink, Body, ErrorText, Loading, Screen, Title } from '@/components/ui';
import { useTournament } from '@/lib/tournament';

export default function EditTeamScreen() {
  const { id, teamId } = useLocalSearchParams<{ id: string; teamId: string }>();
  const { data, error } = useTournament(id);
  const team = data?.teams.find((t) => t.id === teamId);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

  return (
    <Screen>
      <BackLink />
      <Title>Edit team</Title>
      {data && !team ? (
        <Body muted>This team no longer exists.</Body>
      ) : data && team ? (
        <TeamForm
          // Remount if the team loads after the first render, so the form starts with its values.
          key={team.id}
          tournamentId={id}
          team={team}
          usedColors={data.teams.map((t) => t.color)}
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
