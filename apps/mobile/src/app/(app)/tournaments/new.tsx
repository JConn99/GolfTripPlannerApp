import { router } from 'expo-router';
import { TournamentForm } from '@/components/tournament-form';
import { BackLink, Body, Screen, Title } from '@/components/ui';
import { useAuth } from '@/lib/auth';

export default function NewTournamentScreen() {
  const { isGuest } = useAuth();
  return (
    <Screen>
      <BackLink title="Your tournaments" />
      <Title>Create a tournament</Title>
      {isGuest ? (
        <Body muted>Guests can join tournaments but can't create them. Sign in with your email to start your own.</Body>
      ) : (
        <TournamentForm
          mode="create"
          onCreated={(id) => router.replace({ pathname: '/tournaments/[id]', params: { id } })}
          onCancel={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        />
      )}
    </Screen>
  );
}
