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
  colors,
  Eyebrow,
  fonts,
  ErrorText,
  Heading,
  ListRow,
  Loading,
  Mono,
  Screen,
  Small,
  CaptainMark,
  Tag,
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
  const hasDetails = Boolean(dates || tournament.location);
  const unassigned = members.filter((m) => !m.teamId).length;
  const roster = sortRoster(members);

  return (
    <Screen refreshing={refreshing} onRefresh={onRefresh}>
      <BackLink title="Your trips" />
      {/* Trip header: a printed invitation on the ivory page (BRAND.md §5 "The look"). Deep green is kept for
          the welcome screen and, later, the live scoreboard. */}
      <View style={styles.invite}>
        <Eyebrow>{me ? `The trip · ${roleLabel(me.role)}` : 'The trip'}</Eyebrow>
        <Text style={styles.tripName} accessibilityRole="header">
          {tournament.name}
        </Text>
        {dates ? <Mono style={styles.tripDates}>{dates}</Mono> : null}
        {tournament.location ? <Text style={styles.tripPlace}>{tournament.location}</Text> : null}
        {canManage && !hasDetails ? <Small>No dates or location yet.</Small> : null}
        {tournament.description ? <Body>{tournament.description}</Body> : null}
      </View>
      {canManage ? (
        // Ticket-stub strip between fine rules: the code stands out in ink, not in a dark box.
        <View style={styles.codeStrip}>
          <View style={styles.flex}>
            <Text style={styles.codeLabel} maxFontSizeMultiplier={1.6}>
              Join code
            </Text>
            <Text style={styles.joinCode} maxFontSizeMultiplier={1.4} selectable accessibilityLabel={`Join code ${tournament.join_code.split('').join(' ')}`}>
              {tournament.join_code}
            </Text>
          </View>
          <Button
            title="Share"
            accessibilityLabel="Share join code"
            variant="link"
            onPress={() =>
              Share.share({ message: `Join ${tournament.name} on The Annual. Your join code: ${tournament.join_code}` }).catch(() => {})
            }
          />
        </View>
      ) : null}
      {canManage ? (
        <Button
          title="Edit details"
          variant="secondary"
          onPress={() => router.push({ pathname: '/tournaments/[id]/edit', params: { id: tournament.id } })}
        />
      ) : null}
      <ErrorText>{error}</ErrorText>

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
            meta={<MemberMeta m={m} />}
            trailing={<HandicapCell value={m.handicap} />}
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

/** Printed-roster style: role in serif capitals, circled C for captain, team, then status in italic. */
function MemberMeta({ m }: { m: RosterMember }) {
  if (m.role === 'participant' && !m.isCaptain && m.hasJoined && !m.teamName) return null;
  return (
    <View style={styles.metaRow}>
      {m.role !== 'participant' ? <Tag label={roleLabel(m.role)} /> : null}
      {m.isCaptain ? <CaptainMark /> : null}
      {m.teamName ? <Text style={styles.metaText}>{m.teamName}</Text> : null}
      {m.hasJoined ? null : <Tag label="Hasn't joined yet" tone="status" />}
    </View>
  );
}

/** The handicap, right-aligned in its own column like a scorecard. */
function HandicapCell({ value }: { value: number | null }) {
  const handicap = formatHandicap(value);
  if (handicap === null) return null;
  return (
    <Mono style={styles.hcpCell} accessibilityLabel={`handicap ${handicap}`}>
      {handicap}
    </Mono>
  );
}

function TeamCard({ team, players, onEdit }: { team: TeamInfo; players: RosterMember[]; onEdit?: () => void }) {
  const average = formatHandicap(averageHandicap(players.map((p) => p.handicap)));
  const sorted = [...players].sort(
    (a, b) => Number(b.isCaptain) - Number(a.isCaptain) || a.display_name.localeCompare(b.display_name),
  );
  return (
    <Card accent={team.color}>
      <ListRow divider={false} title={<Text style={styles.cardTitle}>{team.name}</Text>} actionLabel={onEdit ? 'Edit' : undefined} actionAccessibilityLabel={`Edit ${team.name}`} onAction={onEdit} />
      <Text style={styles.teamStats}>
        {players.length === 1 ? '1 player' : `${players.length} players`}
        {average !== null ? ` · average handicap ${average}` : ''}
      </Text>
      {/* A little scorecard: ruled rows, player on the left, handicap in a right-hand column. */}
      {sorted.length > 0 ? (
        <View style={styles.scorecard}>
          <View style={styles.scorecardHead} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <Text style={styles.scorecardLabel}>Player</Text>
            <Text style={styles.scorecardLabel}>Hcp</Text>
          </View>
          {sorted.map((p) => (
            <View
              key={p.id}
              style={styles.scorecardRow}
              accessible
              accessibilityLabel={`${p.display_name}${p.isCaptain ? ', captain' : ''}${p.handicap !== null ? `, handicap ${formatHandicap(p.handicap)}` : ''}`}>
              <View style={styles.scorecardName}>
                <Text style={styles.player}>{p.display_name}</Text>
                {p.isCaptain ? <CaptainMark /> : null}
              </View>
              <Mono style={styles.playerHcp}>{p.handicap !== null ? formatHandicap(p.handicap) : '–'}</Mono>
            </View>
          ))}
        </View>
      ) : null}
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
  invite: { gap: 8, marginTop: 4 },
  tripName: { fontSize: 34, lineHeight: 40, fontFamily: fonts.headingRegular, color: colors.primary },
  tripPlace: { fontSize: 15, fontFamily: fonts.body, color: colors.muted },
  tripDates: { fontSize: 14, letterSpacing: 0.4, color: colors.text, marginTop: 2 },
  codeStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 8,
    paddingVertical: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  codeLabel: { fontFamily: fonts.headingRegular, fontSize: 11, letterSpacing: 2.2, textTransform: 'uppercase', color: colors.muted },
  joinCode: { fontSize: 30, fontFamily: fonts.monoMedium, letterSpacing: 5, color: colors.text, fontVariant: ['tabular-nums'] },
  flex: { flex: 1 },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginTop: 4 },
  metaText: { fontSize: 14, fontFamily: fonts.body, color: colors.muted },
  teamStats: { fontSize: 14, fontFamily: fonts.headingRegular, fontStyle: 'italic', color: colors.muted },
  scorecard: { marginTop: 8, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  scorecardHead: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 },
  scorecardLabel: { fontFamily: fonts.headingRegular, fontSize: 11, letterSpacing: 1.8, textTransform: 'uppercase', color: colors.muted },
  scorecardRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 7,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  scorecardName: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  playerHcp: { fontSize: 14, color: colors.text, minWidth: 40, textAlign: 'right' },
  hcpCell: { fontSize: 14, color: colors.text, minWidth: 40, textAlign: 'right' },
  muted: { color: colors.muted },
  cardTitle: { fontSize: 17, fontFamily: fonts.semibold, color: colors.text },
  player: { fontSize: 15, fontFamily: fonts.body, color: colors.text, marginTop: 2 },
  spacer: { flexGrow: 1, minHeight: 24 },
});
