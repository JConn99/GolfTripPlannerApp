import { router } from 'expo-router';
import { TournamentForm } from '@/components/tournament-form';
import { BackLink, Body, Button, Screen, Title } from '@/components/ui';
import { useAuth } from '@/lib/auth';

export default function NewTournamentScreen() {
  const { isGuest } = useAuth();
  return (
    <Screen>
      <BackLink title="Your trips" />
      <Title>Create a trip</Title>
      {isGuest ? (
        <>
          <Body muted>Guests can join trips but can't create them. Create an account to start your own.</Body>
          <Button title="Create an account" onPress={() => router.replace('/create-account')} />
        </>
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
