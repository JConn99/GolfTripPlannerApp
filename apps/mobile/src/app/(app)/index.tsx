import { useCallback, useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { Body, Button, colors, ErrorText, Field, Screen, Title } from '@/components/ui';
import { errorMessage, useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';

type MyTournament = {
  role: 'organizer' | 'admin' | 'participant';
  tournament: { id: string; name: string; start_date: string | null; join_code: string };
};

export default function Home() {
  const { session, isGuest, signOut } = useAuth();
  const userId = session?.user.id;
  const [displayName, setDisplayName] = useState<string | null>(null);
  const [tournaments, setTournaments] = useState<MyTournament[]>([]);
  const [nameInput, setNameInput] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!userId) return;
    const [profile, memberships] = await Promise.all([
      supabase.from('profiles').select('display_name').eq('id', userId).single(),
      supabase
        .from('tournament_members')
        .select('role, tournament:tournaments!inner(id, name, start_date, join_code)')
        .eq('user_id', userId)
        .order('created_at', { ascending: false }),
    ]);
    if (profile.error || memberships.error) {
      setError(errorMessage(profile.error ?? memberships.error));
      return;
    }
    setDisplayName(profile.data.display_name);
    setTournaments(memberships.data);
  }, [userId]);

  useEffect(() => {
    load();
  }, [load]);

  async function onJoin() {
    setError(null);
    setJoining(true);
    try {
      const name = displayName ?? nameInput.trim();
      if (!displayName) {
        const { error: profileError } = await supabase.from('profiles').update({ display_name: name }).eq('id', userId!);
        if (profileError) throw profileError;
      }
      const { error: joinError } = await supabase.rpc('join_tournament', { p_join_code: joinCode, p_display_name: name });
      if (joinError) throw /invalid join code/i.test(joinError.message) ? new Error('No tournament found with that code.') : joinError;
      setJoinCode('');
      await load();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setJoining(false);
    }
  }

  function onSignOut() {
    if (!isGuest) {
      signOut();
      return;
    }
    Alert.alert(
      'Sign out of guest access?',
      "Guest access is tied to this device. You'll need the tournament code to join again.",
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign out', style: 'destructive', onPress: () => signOut() },
      ],
    );
  }

  return (
    <Screen>
      <Title>{displayName ? `Hi, ${displayName}` : 'Welcome'}</Title>
      <Body muted>{isGuest ? 'Signed in as a guest' : session?.user.email}</Body>

      <Text style={styles.section}>Your tournaments</Text>
      {tournaments.length === 0 ? (
        <Body muted>You're not in any tournaments yet. Ask your organizer for a code.</Body>
      ) : (
        tournaments.map(({ role, tournament }) => (
          <View key={tournament.id} style={styles.card}>
            <Text style={styles.cardTitle}>{tournament.name}</Text>
            <Text style={styles.cardMeta}>
              {role[0].toUpperCase() + role.slice(1)}
              {role !== 'participant' ? ` · Code ${tournament.join_code}` : ''}
            </Text>
          </View>
        ))
      )}

      <Text style={styles.section}>Join a tournament</Text>
      {!displayName ? (
        <Field label="Your name" value={nameInput} onChangeText={setNameInput} placeholder="How the group knows you" maxLength={80} />
      ) : null}
      <Field
        label="Tournament code"
        value={joinCode}
        onChangeText={(text) => setJoinCode(text.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))}
        placeholder="ABC234"
        autoCapitalize="characters"
        autoCorrect={false}
      />
      <ErrorText>{error}</ErrorText>
      <Button
        title="Join"
        onPress={onJoin}
        loading={joining}
        disabled={joinCode.length !== 6 || (!displayName && !nameInput.trim())}
      />

      <View style={styles.spacer} />
      <Button title="Sign out" variant="link" onPress={onSignOut} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { fontSize: 18, fontWeight: '700', color: colors.text, marginTop: 20 },
  card: { backgroundColor: colors.surface, borderRadius: 12, padding: 16, gap: 4 },
  cardTitle: { fontSize: 17, fontWeight: '600', color: colors.text },
  cardMeta: { fontSize: 14, color: colors.muted },
  spacer: { flexGrow: 1, minHeight: 24 },
});
