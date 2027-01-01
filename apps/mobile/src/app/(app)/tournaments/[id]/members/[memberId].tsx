import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { DISPLAY_NAME_MAX, errorMessage, formatHandicap, parseHandicap } from '@repo/shared';
import {
  BackLink,
  Body,
  Button,
  ErrorText,
  Field,
  Loading,
  OptionPicker,
  Screen,
  SwitchRow,
  Title,
} from '@/components/ui';
import { supabase } from '@/lib/supabase';
import { confirm, useTournament, type RosterMember, type TeamInfo } from '@/lib/tournament';

export default function EditMemberScreen() {
  const { id, memberId } = useLocalSearchParams<{ id: string; memberId: string }>();
  const { data, error } = useTournament(id);
  const member = data?.members.find((m) => m.id === memberId);

  return (
    <Screen>
      <BackLink />
      <Title>Edit player</Title>
      {data && (!member || !data.canManage) ? (
        <Body muted>{!member ? 'This player is no longer on the roster.' : 'Only the organizer and admins can edit players.'}</Body>
      ) : data && member ? (
        // key: start fresh if a different member loads into this screen.
        <EditMemberForm key={member.id} member={member} members={data.members} teams={data.teams} />
      ) : error ? (
        <ErrorText>{error}</ErrorText>
      ) : (
        <Loading />
      )}
    </Screen>
  );
}

function EditMemberForm({ member, members, teams }: { member: RosterMember; members: RosterMember[]; teams: TeamInfo[] }) {
  const [name, setName] = useState(member.display_name);
  const [handicap, setHandicap] = useState(member.handicap === null ? '' : formatHandicap(member.handicap)!);
  const [isAdmin, setIsAdmin] = useState(member.role === 'admin');
  const [teamId, setTeamId] = useState(member.teamId ?? '');
  const [isCaptain, setIsCaptain] = useState(member.isCaptain);
  const currentCaptain = teamId ? members.find((m) => m.teamId === teamId && m.isCaptain && m.id !== member.id) : undefined;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { isSelf } = member;
  const isOrganizer = member.role === 'organizer';
  // Only people with an account can be Admins; you can't change your own role.
  const canChangeRole = !isOrganizer && !isSelf && member.hasJoined;
  // The Organizer's row can't be removed, and you leave rather than remove yourself.
  const canRemove = !isOrganizer && !isSelf;
  // Undo a wrong roster pick: frees the spot so the right person can claim it.
  const canUnlink = !isOrganizer && !isSelf && member.hasJoined;

  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

  async function onSave() {
    const parsed = parseHandicap(handicap);
    if ('error' in parsed) return setError(parsed.error);
    setError(null);
    setLoading(true);
    const captain = Boolean(teamId) && isCaptain;
    // One captain per team: hand the armband over from the current captain first.
    if (captain && currentCaptain) {
      const { error } = await supabase.from('tournament_members').update({ is_captain: false }).eq('id', currentCaptain.id);
      if (error) {
        setLoading(false);
        return setError(errorMessage(error));
      }
    }
    const { error } = await supabase
      .from('tournament_members')
      .update({
        display_name: name.trim(),
        handicap: parsed.value,
        team_id: teamId || null,
        is_captain: captain,
        ...(canChangeRole ? { role: isAdmin ? ('admin' as const) : ('participant' as const) } : {}),
      })
      .eq('id', member.id);
    setLoading(false);
    if (error) return setError(errorMessage(error));
    back();
  }

  async function onUnlink() {
    const ok = await confirm(
      `Free up ${member.display_name}'s spot?`,
      "Use this if the wrong person picked this name. They'll leave the tournament, the name stays on the roster, and they can rejoin with the join code and pick again.",
      'Free up spot',
    );
    if (!ok) return;
    setError(null);
    setLoading(true);
    const { error } = await supabase.rpc('unlink_member', { p_member_id: member.id });
    setLoading(false);
    if (error) return setError(errorMessage(error));
    back();
  }

  async function onRemove() {
    const ok = member.hasJoined
      ? await confirm(
          `Remove ${member.display_name} from the roster and the tournament?`,
          'They can rejoin with the join code.',
          'Remove',
        )
      : await confirm(`Remove ${member.display_name} from the roster?`, '', 'Remove');
    if (!ok) return;
    setError(null);
    setLoading(true);
    const { error } = await supabase.from('tournament_members').delete().eq('id', member.id);
    setLoading(false);
    if (error) return setError(errorMessage(error));
    back();
  }

  return (
    <>
      <Field label="Name" value={name} onChangeText={setName} maxLength={DISPLAY_NAME_MAX} autoCapitalize="words" />
      <Field
        label="Handicap"
        value={handicap}
        onChangeText={setHandicap}
        placeholder="Optional, e.g. 12.4 or +2.1"
        keyboardType="numbers-and-punctuation"
      />
      {teams.length > 0 ? (
        <OptionPicker
          label="Team"
          options={[{ value: '', label: 'No team' }, ...teams.map((t) => ({ value: t.id, label: t.name, color: t.color ?? undefined }))]}
          value={teamId}
          onChange={(value) => {
            setTeamId(value);
            if (value !== member.teamId) setIsCaptain(false);
          }}
        />
      ) : null}
      {teamId ? (
        <SwitchRow
          label={currentCaptain ? `Team captain (replaces ${currentCaptain.display_name})` : 'Team captain'}
          value={isCaptain}
          onValueChange={setIsCaptain}
        />
      ) : null}
      {canChangeRole ? (
        <SwitchRow label="Admin: can edit the tournament, roster and teams" value={isAdmin} onValueChange={setIsAdmin} />
      ) : null}
      <ErrorText>{error}</ErrorText>
      <Button title="Save" onPress={onSave} loading={loading} disabled={!name.trim()} />
      <Button title="Cancel" variant="link" onPress={back} disabled={loading} />
      {canUnlink ? <Button title="Wrong person? Free up this spot" variant="link" onPress={onUnlink} disabled={loading} /> : null}
      {canRemove ? <Button title="Remove from roster" variant="danger" onPress={onRemove} disabled={loading} /> : null}
    </>
  );
}
