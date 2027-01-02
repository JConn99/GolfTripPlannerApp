import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, AppState, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { DISPLAY_NAME_MAX, formatDateRange, JOIN_CODE_LENGTH, normalizeJoinCode, roleLabel } from '@repo/shared';
import { SpotPicker, type OpenSpot } from '@/components/spot-picker';
import { Body, Button, Card, CardMeta, CardTitle, colors, ErrorText, fonts, Field, Heading, Mono, Screen, Tag, Title, Wordmark } from '@/components/ui';
import { errorMessage, useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';

type MyTournament = {
  role: 'organizer' | 'admin' | 'participant';
  tournament: { id: string; name: string; start_date: string | null; end_date: string | null; location: string | null; join_code: string };
};

export default function Home() {
  const { session, isGuest, signOut } = useAuth();
  const userId = session?.user.id;
  const [displayName, setDisplayName] = useState<string | null>(null);
  const [tournaments, setTournaments] = useState<MyTournament[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  // The signed-in user right now, and whether a load is already running (mount and focus can both fire at once).
  const currentUser = useRef(userId);
  currentUser.current = userId;
  const loading = useRef(false);

  const load = useCallback(async () => {
    if (!userId || loading.current) return;
    loading.current = true;
    const [profile, memberships] = await Promise.all([
      supabase.from('profiles').select('display_name').eq('id', userId).single(),
      supabase
        .from('tournament_members')
        .select('role, tournament:tournaments!inner(id, name, start_date, end_date, location, join_code)')
        .eq('user_id', userId)
        .order('created_at', { ascending: false }),
    ]).finally(() => {
      loading.current = false;
    });
    // Ignore a late answer for someone who is no longer the signed-in user.
    if (currentUser.current !== userId) return;
    if (profile.error || memberships.error) {
      setError(errorMessage(profile.error ?? memberships.error));
      return;
    }
    setError(null);
    setDisplayName(profile.data.display_name);
    setTournaments(memberships.data);
  }, [userId]);

  // Load when the screen first appears and whenever the signed-in user changes. (Not only on focus: right
  // after logging in, the protected-route switch mounts this screen without a focus event, so nothing loaded.)
  useEffect(() => {
    load();
  }, [load]);
  // Reload when coming back to this screen (e.g. after deleting or leaving a trip)...
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );
  // ...and when the app returns to the foreground (e.g. a tournament created on the web).
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') load();
    });
    return () => sub.remove();
  }, [load]);

  async function onRefresh() {
    setRefreshing(true);
    try {
      await load();
    } finally {
      setRefreshing(false);
    }
  }

  function onSignOut() {
    if (!isGuest) {
      signOut();
      return;
    }
    Alert.alert(
      'Log out of guest access?',
      "Guest access is tied to this device. You'll need the join code to join again.",
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Log out', style: 'destructive', onPress: () => signOut() },
      ],
    );
  }

  return (
    <Screen refreshing={refreshing} onRefresh={onRefresh}>
      <Wordmark />
      <Title>{displayName ? `Hi, ${displayName}` : 'Welcome'}</Title>
      <Body muted>{isGuest ? 'Signed in as a guest' : session?.user.email}</Body>
      <ErrorText>{error}</ErrorText>

      {isGuest ? (
        <Card>
          <CardTitle>Keep your trips</CardTitle>
          <CardMeta>
            Guest access only works on this phone. Create an account to log in anywhere and keep your spot on the roster.
          </CardMeta>
          <Button title="Create an account" variant="secondary" onPress={() => router.push('/create-account')} />
        </Card>
      ) : null}

      <Heading count={tournaments.length > 0 ? tournaments.length : undefined}>Your trips</Heading>
      {tournaments.length === 0 ? (
        <Body muted>
          {isGuest
            ? "You're not on any trips yet. Ask your organizer for the join code."
            : "You're not on any trips yet. Start one, or join with your organizer's join code."}
        </Body>
      ) : (
        tournaments.map(({ role, tournament }) => (
          <Card
            key={tournament.id}
            onPress={() => router.push({ pathname: '/tournaments/[id]', params: { id: tournament.id } })}
            accessibilityLabel={`Open ${tournament.name}, ${roleLabel(role)}`}>
            <CardTitle>{tournament.name}</CardTitle>
            {/* Dates in mono (or "Dates to come", matching the web), then the place. */}
            {formatDateRange(tournament.start_date, tournament.end_date) ? (
              <Mono style={styles.cardDates}>{formatDateRange(tournament.start_date, tournament.end_date)}</Mono>
            ) : (
              <Text style={styles.codeLabel}>Dates to come</Text>
            )}
            {tournament.location ? <Text style={styles.cardWhen}>{tournament.location}</Text> : null}
            <View style={styles.cardMeta}>
              <Tag label={roleLabel(role)} />
              {role !== 'participant' ? (
                <Text style={styles.codeLabel} accessibilityLabel={`Join code ${tournament.join_code.split('').join(' ')}`}>
                  Join code <Mono style={styles.code}>{tournament.join_code}</Mono>
                </Text>
              ) : null}
            </View>
          </Card>
        ))
      )}
      {!isGuest ? <Button title="Create a trip" onPress={() => router.push('/tournaments/new')} /> : null}

      <Heading>Join a trip</Heading>
      {userId ? <JoinForm userId={userId} needsName={!displayName} onJoined={load} /> : null}

      <View style={styles.spacer} />
      <Button title="Log out" variant="link" onPress={onSignOut} />
    </Screen>
  );
}

/**
 * Join another tournament by code. If the organizer added names to the roster,
 * the joiner first picks theirs.
 */
function JoinForm({ userId, needsName, onJoined }: { userId: string; needsName: boolean; onJoined: () => Promise<void> }) {
  const [name, setName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  // null = code not checked yet; [] = no open spots (or "I'm not listed")
  const [spots, setSpots] = useState<OpenSpot[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function reset() {
    setJoinCode('');
    setSpots(null);
    setName('');
    setError(null);
  }

  /** Join as a new player, or into a picked roster spot. */
  async function join(spot: OpenSpot | null) {
    setError(null);
    setLoading(true);
    try {
      const displayName = spot ? spot.display_name : name.trim();
      // Save a profile name only for "I'm not listed": a picked spot's name was typed by the organizer.
      if (needsName && !spot) {
        const { error } = await supabase.from('profiles').update({ display_name: displayName }).eq('id', userId);
        if (error) throw error;
      }
      const { error } = await supabase.rpc('join_tournament', {
        p_join_code: joinCode,
        ...(needsName && !spot ? { p_display_name: displayName } : {}),
        ...(spot ? { p_member_id: spot.member_id } : {}),
      });
      if (error) throw error;
      reset();
      await onJoined();
    } catch (e) {
      setError(errorMessage(e));
      if (spot) {
        // Someone may have taken the spot: refresh the list.
        const { data } = await supabase.rpc('tournament_open_spots', { p_join_code: joinCode });
        setSpots(data ?? []);
      }
    } finally {
      setLoading(false);
    }
  }

  async function onContinue() {
    if (spots !== null) return join(null); // "I'm not listed", or no open spots
    setError(null);
    setLoading(true);
    try {
      const { data, error } = await supabase.rpc('tournament_open_spots', { p_join_code: joinCode });
      if (error) throw error;
      setSpots(data);
      // No roster names to pick from: join straight away unless we still need a name.
      if (data.length === 0 && !needsName) await join(null);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }

  if (spots && spots.length > 0) {
    return (
      <>
        <SpotPicker spots={spots} disabled={loading} onPick={join} onNotListed={() => setSpots([])} />
        <ErrorText>{error}</ErrorText>
        <Button title="Use a different code" variant="link" onPress={reset} disabled={loading} />
      </>
    );
  }

  const askName = needsName && spots !== null;
  return (
    <>
      <Field
        label="Join code"
        mono
        value={joinCode}
        onChangeText={(text) => {
          setJoinCode(normalizeJoinCode(text));
          setSpots(null);
        }}
        placeholder="ABC234"
        autoCapitalize="characters"
        autoCorrect={false}
      />
      {askName ? (
        <Field
          label="Your name"
          value={name}
          onChangeText={setName}
          placeholder="How the group knows you"
          autoComplete="name"
          maxLength={DISPLAY_NAME_MAX}
          autoFocus
        />
      ) : null}
      <ErrorText>{error}</ErrorText>
      <Button
        title={spots === null ? 'Continue' : 'Join trip'}
        onPress={onContinue}
        loading={loading}
        disabled={joinCode.length !== JOIN_CODE_LENGTH || (askName && !name.trim())}
      />
    </>
  );
}

const styles = StyleSheet.create({
  spacer: { flexGrow: 1, minHeight: 24 },
  cardMeta: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 6 },
  codeLabel: { fontFamily: fonts.headingRegular, fontStyle: 'italic', fontSize: 14, color: colors.muted },
  code: { fontSize: 13, letterSpacing: 1.5, fontStyle: 'normal', color: colors.text },
  cardWhen: { fontSize: 14, fontFamily: fonts.body, color: colors.muted },
  cardDates: { fontSize: 13, color: colors.text, marginTop: 2 },
});
