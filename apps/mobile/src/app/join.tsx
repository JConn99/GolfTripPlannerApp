import { useState } from 'react';
import { router } from 'expo-router';
import { Body, Button, ErrorText, Field, Screen, Title } from '@/components/ui';
import { errorMessage, useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { formatDateRange, JOIN_CODE_LENGTH, normalizeJoinCode } from '@repo/shared';

// No stack header (it didn't render reliably in Expo Go), so the screen has its own way back.
function backToSignIn() {
  if (router.canGoBack()) router.back();
  else router.replace('/sign-in');
}

type Preview = { name: string; start_date: string | null; end_date: string | null; location: string | null };

export default function JoinAsGuest() {
  const { joinAsGuest } = useAuth();
  const [joinCode, setJoinCode] = useState('');
  const [preview, setPreview] = useState<Preview | null>(null);
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onLookUp() {
    setError(null);
    setLoading(true);
    try {
      const { data, error: rpcError } = await supabase.rpc('tournament_preview', { p_join_code: joinCode });
      if (rpcError) throw rpcError;
      if (!data?.length) {
        setError('No tournament found with that code. Check it with your organizer.');
        return;
      }
      setPreview(data[0]);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }

  async function onJoin() {
    setError(null);
    setLoading(true);
    try {
      await joinAsGuest(joinCode, name);
      // Success: the layout moves the now-signed-in guest into the app.
    } catch (e) {
      setError(errorMessage(e));
      setLoading(false);
    }
  }

  if (!preview) {
    return (
      <Screen>
        <Title>Enter your join code</Title>
        <Body muted>Your organizer can find the 6-character join code on the tournament page.</Body>
        <Field
          label="Join code"
          value={joinCode}
          onChangeText={(text) => setJoinCode(normalizeJoinCode(text))}
          placeholder="ABC234"
          autoCapitalize="characters"
          autoCorrect={false}
          returnKeyType="next"
          onSubmitEditing={onLookUp}
        />
        <ErrorText>{error}</ErrorText>
        <Button title="Continue" onPress={onLookUp} loading={loading} disabled={joinCode.length !== JOIN_CODE_LENGTH} />
        <Button title="Back to sign in" variant="link" onPress={backToSignIn} />
      </Screen>
    );
  }

  const details = [formatDateRange(preview.start_date, preview.end_date), preview.location].filter(Boolean).join(' · ');

  return (
    <Screen>
      <Title>Join {preview.name}?</Title>
      {details ? <Body muted>{details}</Body> : null}
      <Field
        label="Your name"
        value={name}
        onChangeText={setName}
        placeholder="How the group knows you"
        autoComplete="name"
        textContentType="name"
        returnKeyType="join"
        onSubmitEditing={onJoin}
        maxLength={80}
      />
      <ErrorText>{error}</ErrorText>
      <Button title="Join tournament" onPress={onJoin} loading={loading} disabled={!name.trim()} />
      <Body muted>You can create a full account later to keep your history across devices.</Body>
      <Button
        title="Use a different code"
        variant="link"
        onPress={() => {
          setPreview(null);
          setError(null);
        }}
      />
    </Screen>
  );
}
