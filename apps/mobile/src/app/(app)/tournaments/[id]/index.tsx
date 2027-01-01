import { useState } from 'react';
import { Share, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import {
  averageHandicap,
  errorMessage,
  formatDateRange,
  formatHandicap,
  MAX_TEAMS,
  roleLabel,
} from '@repo/shared';
import {
  BackLink,
  Body,
  Button,
  Card,
  CardMeta,
  CardTitle,
  colors,
  fonts,
  ErrorText,
  Heading,
  ListRow,
  Loading,
  Screen,
  Small,
  Title,
} from '@/components/ui';
import { supabase } from '@/lib/supabase';
import { confirm, sortRoster, useTournament, type RosterMember, type TeamInfo } from '@/lib/tournament';

export default function TournamentScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, notFound, error, reload } = useTournament(id);
  const [refreshing, setRefreshing] = useState(false);

  async function onRefresh() {
    setRefreshing(true);
    await reload();
    setRefreshing(false);
  }

  if (notFound) {
    return (
      <Screen>
        <BackLink title="Your trips" />
        <Title>Trip not found</Title>
        <Body muted>It may have been deleted, or you're no longer on its roster.</Body>
      </Screen>
    );
  }
  if (!data) {
    return (
      <Screen>
        <BackLink title="Your trips" />
        {error ? <ErrorText>{error}</ErrorText> : <Loading />}
      </Screen>
    );
  }

  const { tournament, members, teams, me, isOrganizer, canManage } = data;
  const dates = formatDateRange(tournament.start_date, tournament.end_date);
  const details = [dates, tournament.location].filter(Boolean).join(' · ');
  const unassigned = members.filter((m) => !m.teamId).length;
  const roster = sortRoster(members);

  return (
    <Screen refreshing={refreshing} onRefresh={onRefresh}>
      <BackLink title="Your trips" />
      <Title>{tournament.name}</Title>
      {details ? <Body muted>{details}</Body> : null}
      {tournament.description ? <Body>{tournament.description}</Body> : null}
      {canManage && !details ? <Small>No dates or location yet.</Small> : null}
      {canManage ? (
        <Button
          title="Edit details"
          variant="secondary"
          onPress={() => router.push({ pathname: '/tournaments/[id]/edit', params: { id: tournament.id } })}
        />
      ) : null}
      <ErrorText>{error}</ErrorText>

      {canManage ? (
        <Card>
          <CardMeta>Join code</CardMeta>
          <Text style={styles.joinCode} selectable accessibilityLabel={`Join code ${tournament.join_code.split('').join(' ')}`}>
            {tournament.join_code}
          </Text>
          <CardMeta>Share it with the group so they can join.</CardMeta>
          <Button
            title="Share join code"
            variant="link"
            onPress={() =>
              Share.share({ message: `Join ${tournament.name} on The Annual. Your join code: ${tournament.join_code}` }).catch(() => {})
            }
          />
        </Card>
      ) : null}

      {/* Teams */}
      {teams.length > 0 || canManage ? <Heading>Teams</Heading> : null}
      {teams.length === 0 && canManage ? (
        <Small>Add the sides for your team competition, then put players on them from the roster.</Small>
      ) : null}
      {teams.map((team) => (
        <TeamCard
          key={team.id}
          team={team}
          players={members.filter((m) => m.teamId === team.id)}
          onEdit={
            canManage
              ? () => router.push({ pathname: '/tournaments/[id]/teams/[teamId]', params: { id: tournament.id, teamId: team.id } })
              : undefined
          }
        />
      ))}
      {canManage && teams.length > 0 && unassigned > 0 ? (
        <Small>
          {unassigned === 1 ? "1 player isn't" : `${unassigned} players aren't`} on a team yet. Use Edit on the roster to
          assign them.
        </Small>
      ) : null}
      {canManage && teams.length < MAX_TEAMS ? (
        <Button
          title="Add a team"
          variant="secondary"
          onPress={() => router.push({ pathname: '/tournaments/[id]/teams/new', params: { id: tournament.id } })}
        />
      ) : null}

      {/* Roster */}
      <Heading count={roster.length}>Roster</Heading>
      <View>
        {roster.map((m) => (
          <ListRow
            key={m.id}
            title={
              <>
                {m.display_name}
                {m.isSelf ? <Text style={styles.muted}> (you)</Text> : null}
              </>
            }
            meta={memberMeta(m)}
            actionLabel={canManage ? 'Edit' : undefined}
            actionAccessibilityLabel={`Edit ${m.display_name}`}
            onAction={() =>
              router.push({ pathname: '/tournaments/[id]/members/[memberId]', params: { id: tournament.id, memberId: m.id } })
            }
          />
        ))}
      </View>
      {canManage ? (
        <Button
          title="Add a player"
          variant="secondary"
          onPress={() => router.push({ pathname: '/tournaments/[id]/add-player', params: { id: tournament.id } })}
        />
      ) : null}
      {canManage && roster.some((m) => !m.hasJoined) ? (
        <Small>Add players before they join so you can set up the roster and teams early. They'll pick their name when they join.</Small>
      ) : null}

      <View style={styles.spacer} />
      {me ? (
        <LeaveOrDelete tournamentId={tournament.id} tournamentName={tournament.name} memberId={me.id} isOrganizer={isOrganizer} />
      ) : null}
    </Screen>
  );
}

function memberMeta(m: RosterMember): string {
  const handicap = formatHandicap(m.handicap);
  return [
    m.role !== 'participant' ? roleLabel(m.role) : null,
    handicap !== null ? `Handicap ${handicap}` : null,
    m.teamName ? (m.isCaptain ? `${m.teamName} captain` : m.teamName) : null,
    m.hasJoined ? null : "Hasn't joined yet",
  ]
    .filter(Boolean)
    .join(' · ');
}

function TeamCard({ team, players, onEdit }: { team: TeamInfo; players: RosterMember[]; onEdit?: () => void }) {
  const captain = players.find((p) => p.isCaptain);
  const average = formatHandicap(averageHandicap(players.map((p) => p.handicap)));
  const sorted = [...players].sort(
    (a, b) => Number(b.isCaptain) - Number(a.isCaptain) || a.display_name.localeCompare(b.display_name),
  );
  return (
    <Card accent={team.color}>
      <ListRow divider={false} title={<Text style={styles.cardTitle}>{team.name}</Text>} actionLabel={onEdit ? 'Edit' : undefined} actionAccessibilityLabel={`Edit ${team.name}`} onAction={onEdit} />
      <CardMeta>
        {[
          players.length === 1 ? '1 player' : `${players.length} players`,
          captain ? `Captain ${captain.display_name}` : null,
          average !== null ? `Avg. handicap ${average}` : null,
        ]
          .filter(Boolean)
          .join(' · ')}
      </CardMeta>
      {sorted.map((p) => (
        <Text key={p.id} style={styles.player}>
          {p.display_name}
          {p.isCaptain ? <Text style={styles.muted}> (captain)</Text> : null}
          {p.handicap !== null ? <Text style={styles.muted}> · {formatHandicap(p.handicap)}</Text> : null}
        </Text>
      ))}
    </Card>
  );
}

/** Organizer: delete the tournament. Everyone else: leave it. */
function LeaveOrDelete({
  tournamentId,
  tournamentName,
  memberId,
  isOrganizer,
}: {
  tournamentId: string;
  tournamentName: string;
  memberId: string;
  isOrganizer: boolean;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onPress() {
    const ok = isOrganizer
      ? await confirm(
          `Delete "${tournamentName}"?`,
          "This removes it for everyone, including the roster and teams. It can't be undone.",
          'Delete trip',
        )
      : await confirm(`Leave "${tournamentName}"?`, "You'll need the join code to get back in.", 'Leave trip');
    if (!ok) return;
    setError(null);
    setLoading(true);
    const { error } = isOrganizer
      ? await supabase.from('tournaments').delete().eq('id', tournamentId)
      : await supabase.from('tournament_members').delete().eq('id', memberId);
    if (error) {
      setError(errorMessage(error));
      setLoading(false);
      return;
    }
    router.replace('/');
  }

  return (
    <>
      <ErrorText>{error}</ErrorText>
      <Button
        title={isOrganizer ? 'Delete trip' : 'Leave trip'}
        variant="danger"
        onPress={onPress}
        loading={loading}
      />
    </>
  );
}

const styles = StyleSheet.create({
  joinCode: { fontSize: 32, fontFamily: fonts.bold, letterSpacing: 4, color: colors.text, marginVertical: 4, fontVariant: ['tabular-nums'] },
  muted: { color: colors.muted },
  cardTitle: { fontSize: 17, fontFamily: fonts.semibold, color: colors.text },
  player: { fontSize: 15, fontFamily: fonts.body, color: colors.text, marginTop: 2 },
  spacer: { flexGrow: 1, minHeight: 24 },
});
