import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useGlobalSearchParams, useLocalSearchParams } from 'expo-router';
import { formatDateRange, formatDayHeading, formatTimeRange, groupByDay, kindLabel, roleLabel } from '@repo/shared';
import { BackLink, Body, Button, colors, ErrorText, Eyebrow, fonts, Loading, Mono, Screen, Tag, Title } from '@/components/ui';
import { useItinerary, type ItineraryEntry } from '@/lib/itinerary';

/** The trip's schedule, day by day (a printed tee sheet: mono times, ruled rows). */
export default function ItineraryScreen() {
  const local = useLocalSearchParams<{ id: string }>();
  const global = useGlobalSearchParams<{ id: string }>();
  const id = local.id ?? global.id;
  const { data, notFound, error, reload } = useItinerary(id);
  const [refreshing, setRefreshing] = useState(false);

  async function onRefresh() {
    setRefreshing(true);
    await reload();
    setRefreshing(false);
  }

  if (notFound) {
    return (
      <Screen>
        <BackLink title="Your trips" fallback="/" />
        <Title>Trip not found</Title>
      </Screen>
    );
  }
  if (!data) {
    return <Screen>{error ? <ErrorText>{error}</ErrorText> : <Loading />}</Screen>;
  }

  const { trip, role, canManage, entries } = data;
  // Same header as the Trip tab (label, name, dates, place), so switching tabs doesn't shift it.
  const dates = formatDateRange(trip.start_date, trip.end_date);
  const schedule = groupByDay(entries);

  return (
    <Screen refreshing={refreshing} onRefresh={onRefresh}>
      <BackLink title="Your trips" fallback="/" />
      <View style={styles.header}>
        <Eyebrow>{role ? `The trip · ${roleLabel(role)}` : 'The trip'}</Eyebrow>
        <Text style={styles.tripName} accessibilityRole="header">
          {trip.name}
        </Text>
        {dates ? <Mono style={styles.dates}>{dates}</Mono> : null}
        {trip.location ? <Text style={styles.place}>{trip.location}</Text> : null}
      </View>
      <ErrorText>{error}</ErrorText>

      {canManage ? (
        <Button
          title="Add to the itinerary"
          variant="secondary"
          onPress={() => router.push({ pathname: '/tournaments/[id]/itinerary/new', params: { id: trip.id } })}
        />
      ) : null}

      {schedule.length === 0 ? (
        <Body muted>
          {canManage
            ? 'Nothing on the schedule yet. Add tee times, dinners and plans so everyone knows where to be.'
            : 'Nothing on the schedule yet. Your organizer will add tee times and plans here.'}
        </Body>
      ) : null}

      {schedule.map(({ day, items }) => (
        <View key={day} style={styles.day}>
          <Text style={styles.dayHeading} accessibilityRole="header">
            {formatDayHeading(day)}
          </Text>
          {items.map((item) => (
            <EntryRow
              key={item.id}
              item={item}
              onEdit={
                canManage
                  ? () => router.push({ pathname: '/tournaments/[id]/itinerary/[itemId]', params: { id: trip.id, itemId: item.id } })
                  : undefined
              }
            />
          ))}
        </View>
      ))}
    </Screen>
  );
}

function EntryRow({ item, onEdit }: { item: ItineraryEntry; onEdit?: () => void }) {
  const time = formatTimeRange(item.start_time, item.end_time);
  const content = (
    <>
      <View style={styles.rowTop}>
        {time ? <Mono style={styles.time}>{time}</Mono> : <Text style={styles.italic}>Time to come</Text>}
        {onEdit ? <Text style={styles.edit}>Edit</Text> : null}
      </View>
      <Tag label={kindLabel(item.kind)} />
      <Text style={styles.title}>{item.title}</Text>
      {item.location ? <Text style={styles.muted}>{item.location}</Text> : null}
      {item.notes ? <Text style={styles.notes}>{item.notes}</Text> : null}
      {item.kind === 'tee_time' ? (
        item.groups.length > 0 ? (
          item.groups.map((g, i) => (
            <Text key={i} style={styles.group}>
              <Text style={styles.groupLabel}>Group {i + 1} </Text>
              {g.map((p) => p.name).join(', ')}
            </Text>
          ))
        ) : (
          <Text style={styles.italic}>Groups to come</Text>
        )
      ) : null}
    </>
  );
  if (!onEdit) return <View style={styles.row}>{content}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[
        item.title,
        kindLabel(item.kind),
        time ?? 'time to come',
        item.location,
        item.notes,
        item.kind === 'tee_time'
          ? item.groups.length > 0
            ? item.groups.map((g, i) => `group ${i + 1}: ${g.map((p) => p.name).join(', ')}`).join('; ')
            : 'groups to come'
          : null,
      ]
        .filter(Boolean)
        .join(', ')}
      accessibilityHint="Edit this event"
      onPress={onEdit}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: { gap: 6 },
  tripName: { fontSize: 30, lineHeight: 36, fontFamily: fonts.headingRegular, color: colors.primary },
  dates: { fontSize: 14, color: colors.text },
  place: { fontSize: 15, fontFamily: fonts.body, color: colors.muted },
  day: { marginTop: 12 },
  dayHeading: {
    fontSize: 21,
    lineHeight: 28,
    fontFamily: fonts.headingRegular,
    color: colors.primary,
    paddingBottom: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  row: { gap: 3, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  pressed: { opacity: 0.7 },
  rowTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  time: { fontSize: 15, color: colors.text },
  edit: { fontSize: 15, fontFamily: fonts.semibold, color: colors.primary },
  title: { fontSize: 19, lineHeight: 25, fontFamily: fonts.headingRegular, color: colors.text },
  muted: { fontSize: 15, fontFamily: fonts.body, color: colors.muted },
  notes: { fontSize: 14, fontFamily: fonts.body, color: colors.muted },
  italic: { fontSize: 14, fontFamily: fonts.headingRegular, fontStyle: 'italic', color: colors.muted },
  group: { fontSize: 15, fontFamily: fonts.body, color: colors.text },
  groupLabel: { fontSize: 11, fontFamily: fonts.headingRegular, letterSpacing: 1.8, textTransform: 'uppercase', color: colors.primary },
});
