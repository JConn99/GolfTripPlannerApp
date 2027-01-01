import { useState } from 'react';
import { router } from 'expo-router';
import { SpotPicker, type OpenSpot } from '@/components/spot-picker';
import { Body, Button, ErrorText, Field, Screen, Title, Wordmark } from '@/components/ui';
import { errorMessage, useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { formatDateRange, JOIN_CODE_LENGTH, normalizeJoinCode } from '@repo/shared';

// No stack header (it didn't render reliably in Expo Go), so the screen has its own way back.
function backToWelcome() {
  if (router.canGoBack()) router.back();
  else router.replace('/welcome');
}

type Preview = { name: string; start_date: string | null; end_date: string | null; location: string | null };

export default function JoinAsGuest() {
  const { joinAsGuest } = useAuth();
  const [joinCode, setJoinCode] = useState('');
  const [preview, setPreview] = useState<Preview | null>(null);
  const [spots, setSpots] = useState<OpenSpot[]>([]);
  // Show the roster picker first when the organizer added names; "I'm not listed" moves on to the name form.
  const [notListed, setNotListed] = useState(false);
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onLookUp() {
    setError(null);
    setLoading(true);
    try {
      const [previewResult, spotsResult] = await Promise.all([
        supabase.rpc('tournament_preview', { p_join_code: joinCode }),
        supabase.rpc('tournament_open_spots', { p_join_code: joinCode }),
      ]);
      if (previewResult.error) throw previewResult.error;
      if (!previewResult.data?.length) {
        setError('No trip found with that code. Check it with your organizer.');
        return;
      }
      setSpots(spotsResult.data ?? []);
      setNotListed(false);
      setPreview(previewResult.data[0]);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }

  /** Join as a new player, or into a picked roster spot. */
  async function join(displayName: string, spot: OpenSpot | null) {
    setError(null);
    setLoading(true);
    try {
      await joinAsGuest(joinCode, displayName, spot?.member_id);
      // Success: the layout moves the now-signed-in guest into the app.
    } catch (e) {
      setError(errorMessage(e));
      setLoading(false);
      if (spot) {
        // Someone may have taken the spot: refresh the list.
        const { data } = await supabase.rpc('tournament_open_spots', { p_join_code: joinCode });
        setSpots(data ?? []);
      }
    }
  }

  const onJoin = () => join(name, null);

  if (!preview) {
    return (
      <Screen>
        <Wordmark />
        <Title>Enter your join code</Title>
        <Body muted>Your organizer can find the 6-character join code on the trip page.</Body>
        <Field
          label="Join code"
          mono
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
        <Button title="Back" variant="link" onPress={backToWelcome} />
      </Screen>
    );
  }

  const details = [formatDateRange(preview.start_date, preview.end_date), preview.location].filter(Boolean).join(' · ');

  return (
    <Screen>
      <Wordmark />
      <Title>Join {preview.name}?</Title>
      {details ? <Body muted>{details}</Body> : null}
      {spots.length > 0 && !notListed ? (
        <>
          <SpotPicker
            spots={spots}
            disabled={loading}
            onPick={(spot) => join(spot.display_name, spot)}
            onNotListed={() => {
              setError(null);
              setNotListed(true);
            }}
          />
          <ErrorText>{error}</ErrorText>
        </>
      ) : (
        <>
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
          <Button title="Join trip" onPress={onJoin} loading={loading} disabled={!name.trim()} />
          {spots.length > 0 ? (
            <Button title="Back to the roster names" variant="link" onPress={() => setNotListed(false)} disabled={loading} />
          ) : null}
        </>
      )}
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
