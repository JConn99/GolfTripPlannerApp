import { useState } from 'react';
import { errorMessage, TEAM_COLORS, TEAM_NAME_MAX } from '@repo/shared';
import { supabase } from '@/lib/supabase';
import { confirm, type TeamInfo } from '@/lib/tournament';
import { Button, ColorPicker, ErrorText, Field } from './ui';

/** Add a team, or edit/delete one. */
export function TeamForm({
  tournamentId,
  team,
  sortOrder,
  usedColors,
  onDone,
}: {
  tournamentId: string;
  team?: TeamInfo;
  sortOrder?: number;
  usedColors: (string | null)[];
  onDone: () => void;
}) {
  const firstFree = TEAM_COLORS.find((c) => !usedColors.includes(c.hex))?.hex ?? TEAM_COLORS[0].hex;
  const [name, setName] = useState(team?.name ?? '');
  const [color, setColor] = useState<string>(team?.color ?? firstFree);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit() {
    setError(null);
    setLoading(true);
    const { error } = team
      ? await supabase.from('teams').update({ name: name.trim(), color }).eq('id', team.id)
      : await supabase
          .from('teams')
          .insert({ tournament_id: tournamentId, name: name.trim(), color, sort_order: sortOrder ?? 0 });
    setLoading(false);
    if (error) return setError(errorMessage(error));
    onDone();
  }

  async function onDelete() {
    if (!team) return;
    if (!(await confirm(`Delete ${team.name}?`, 'Its players stay on the roster without a team.', 'Delete team'))) return;
    setError(null);
    setLoading(true);
    const { error } = await supabase.from('teams').delete().eq('id', team.id);
    setLoading(false);
    if (error) return setError(errorMessage(error));
    onDone();
  }

  return (
    <>
      <Field
        label="Team name"
        value={name}
        onChangeText={setName}
        placeholder="e.g. The Hackers"
        maxLength={TEAM_NAME_MAX}
        autoFocus={!team}
      />
      <ColorPicker label="Color" options={TEAM_COLORS} value={color} onChange={setColor} />
      <ErrorText>{error}</ErrorText>
      <Button title={team ? 'Save' : 'Add team'} onPress={onSubmit} loading={loading} disabled={!name.trim()} />
      <Button title="Cancel" variant="link" onPress={onDone} disabled={loading} />
      {team ? <Button title="Delete team" variant="danger" onPress={onDelete} disabled={loading} /> : null}
    </>
  );
}
