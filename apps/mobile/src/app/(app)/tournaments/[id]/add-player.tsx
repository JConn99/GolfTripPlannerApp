import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { DISPLAY_NAME_MAX, errorMessage, parseHandicap } from '@repo/shared';
import { BackLink, Body, Button, ErrorText, Field, Screen, Small, Title } from '@/components/ui';
import { supabase } from '@/lib/supabase';

export default function AddPlayerScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [name, setName] = useState('');
  const [handicap, setHandicap] = useState('');
  const [added, setAdded] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onAdd() {
    const parsed = parseHandicap(handicap);
    if ('error' in parsed) return setError(parsed.error);
    setError(null);
    setLoading(true);
    const { error } = await supabase
      .from('tournament_members')
      .insert({ tournament_id: id, display_name: name.trim(), handicap: parsed.value });
    setLoading(false);
    if (error) return setError(errorMessage(error));
    // Stay on the form for the next player.
    setAdded((a) => [...a, name.trim()]);
    setName('');
    setHandicap('');
  }

  return (
    <Screen>
      <BackLink />
      <Title>Add a player</Title>
      <Small>Add players before they join. They'll pick their name when they join.</Small>
      <Field label="Name" value={name} onChangeText={setName} maxLength={DISPLAY_NAME_MAX} autoFocus autoCapitalize="words" />
      <Field
        label="Handicap"
        value={handicap}
        onChangeText={setHandicap}
        placeholder="Optional, e.g. 12.4 or +2.1"
        keyboardType="numbers-and-punctuation"
        returnKeyType="done"
        onSubmitEditing={() => name.trim() && onAdd()}
      />
      <ErrorText>{error}</ErrorText>
      {added.length > 0 ? <Body muted>Added: {added.join(', ')}</Body> : null}
      <Button title="Add player" onPress={onAdd} loading={loading} disabled={!name.trim()} />
      <Button
        title="Done"
        variant="link"
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        disabled={loading}
      />
    </Screen>
  );
}
