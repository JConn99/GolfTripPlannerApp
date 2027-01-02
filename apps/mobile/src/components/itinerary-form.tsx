import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  errorMessage,
  ITINERARY_KINDS,
  ITINERARY_LOCATION_MAX,
  ITINERARY_NOTES_MAX,
  ITINERARY_TITLE_MAX,
  itineraryItemToRow,
  validateItineraryItem,
  type ItineraryInput,
  type ItineraryKind,
} from '@repo/shared';
import { supabase } from '@/lib/supabase';
import { confirm } from '@/lib/tournament';
import type { ItineraryEntry, Player } from '@/lib/itinerary';
import { DateField } from './date-field';
import { TimeField } from './time-field';
import { Button, colors, ErrorText, Field, fonts, OptionPicker, Small } from './ui';

/** Add or edit an itinerary event; tee times get an optional groups editor. */
export function ItineraryForm({
  tournamentId,
  roster,
  defaultDay,
  item,
  onDone,
}: {
  tournamentId: string;
  roster: Player[];
  defaultDay: string;
  item?: ItineraryEntry;
  onDone: () => void;
}) {
  const [values, setValues] = useState<ItineraryInput>({
    kind: item?.kind ?? 'tee_time',
    title: item?.title ?? '',
    day: item?.day ?? defaultDay,
    startTime: item?.start_time?.slice(0, 5) ?? '',
    endTime: item?.end_time?.slice(0, 5) ?? '',
    location: item?.location ?? '',
    notes: item?.notes ?? '',
  });
  const [groups, setGroups] = useState<Player[][]>(item?.groups ?? []);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const kind = ITINERARY_KINDS.find((k) => k.kind === values.kind) ?? ITINERARY_KINDS[0]!;
  const set = (key: keyof ItineraryInput) => (value: string) => setValues((v) => ({ ...v, [key]: value }));

  async function onSave() {
    const problem = validateItineraryItem(values);
    if (problem) return setError(problem);
    setError(null);
    setLoading(true);
    try {
      const row = itineraryItemToRow(values);
      let itemId = item?.id;
      if (itemId) {
        // .select() so a blocked update (e.g. no longer an admin) shows an error instead of "saved".
        const { data, error } = await supabase.from('itinerary_items').update(row).eq('id', itemId).select('id');
        if (error) throw error;
        if (!data?.length) throw new Error("You can't change this event anymore.");
      } else {
        const { data, error } = await supabase
          .from('itinerary_items')
          .insert({ ...row, tournament_id: tournamentId })
          .select('id')
          .single();
        if (error) throw error;
        itemId = data.id;
      }
      // Tee groups are optional; save them (all at once) only for tee times.
      if (values.kind === 'tee_time' && (item || groups.some((g) => g.length > 0))) {
        const payload = groups.filter((g) => g.length > 0).map((g) => g.map((p) => p.id));
        const { error } = await supabase.rpc('set_tee_time_groups', { p_item_id: itemId, p_groups: payload });
        if (error) throw error;
      }
      onDone();
    } catch (e) {
      setError(errorMessage(e));
      setLoading(false);
    }
  }

  async function onDelete() {
    if (!item) return;
    if (!(await confirm(`Delete ${item.title}?`, "It comes off everyone's itinerary.", 'Delete'))) return;
    setLoading(true);
    const { data, error } = await supabase.from('itinerary_items').delete().eq('id', item.id).select('id');
    if (error || !data?.length) {
      setError(error ? errorMessage(error) : "You can't change this event anymore.");
      setLoading(false);
      return;
    }
    onDone();
  }

  return (
    <>
      <OptionPicker<ItineraryKind>
        label="Type"
        options={ITINERARY_KINDS.map((k) => ({ value: k.kind, label: k.label }))}
        value={values.kind}
        onChange={(k) => setValues((v) => ({ ...v, kind: k }))}
      />
      <Field
        label={kind.titleLabel}
        value={values.title}
        onChangeText={set('title')}
        placeholder={kind.titlePlaceholder}
        maxLength={ITINERARY_TITLE_MAX}
      />
      <DateField label="Day" accessibilityName="day" value={values.day} onChange={set('day')} suggested={defaultDay} />
      <TimeField label="Starts" accessibilityName="start time" value={values.startTime} onChange={set('startTime')} />
      <TimeField
        label="Ends"
        accessibilityName="end time"
        value={values.endTime}
        onChange={set('endTime')}
        suggested={values.startTime || '10:00'}
      />
      <Small>Times are local to the trip. Leave the time empty if it isn&apos;t set yet.</Small>
      <Field
        label={values.kind === 'travel' ? 'From / to' : 'Address'}
        value={values.location}
        onChangeText={set('location')}
        placeholder="Optional"
        maxLength={ITINERARY_LOCATION_MAX}
      />
      <Field
        label="Notes"
        value={values.notes}
        onChangeText={set('notes')}
        placeholder="Optional"
        maxLength={ITINERARY_NOTES_MAX}
        multiline
      />
      {values.kind === 'tee_time' ? <GroupsEditor roster={roster} groups={groups} onChange={setGroups} /> : null}
      <ErrorText>{error}</ErrorText>
      <Button title={item ? 'Save' : 'Add to the itinerary'} onPress={onSave} loading={loading} disabled={!values.title.trim()} />
      <Button title="Cancel" variant="link" onPress={onDone} disabled={loading} />
      {item ? <Button title="Delete" variant="danger" onPress={onDelete} disabled={loading} /> : null}
    </>
  );
}

/** Optional tee groups: tap a player to add them to the group; each player in at most one group. */
function GroupsEditor({ roster, groups, onChange }: { roster: Player[]; groups: Player[][]; onChange: (g: Player[][]) => void }) {
  const taken = new Set(groups.flat().map((p) => p.id));
  const available = roster.filter((p) => !taken.has(p.id));

  return (
    <View style={styles.editor}>
      <Text style={styles.editorLabel}>Groups</Text>
      <Small>Optional. Leave this empty and set the groups on the day if they aren&apos;t decided yet.</Small>
      {groups.map((group, gi) => (
        <View key={gi} style={styles.group}>
          <View style={styles.groupHead}>
            <Text style={styles.groupLabel}>Group {gi + 1}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Remove group ${gi + 1}`}
              onPress={() => onChange(groups.filter((_, i) => i !== gi))}
              style={styles.action}>
              <Text style={styles.link}>Remove group</Text>
            </Pressable>
          </View>
          {group.map((p) => (
            <View key={p.id} style={styles.playerRow}>
              <Text style={styles.player}>{p.name}</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Remove ${p.name} from group ${gi + 1}`}
                onPress={() => onChange(groups.map((g, i) => (i === gi ? g.filter((x) => x.id !== p.id) : g)))}
                style={styles.action}>
                <Text style={styles.link}>Remove</Text>
              </Pressable>
            </View>
          ))}
          {available.length > 0 ? (
            <View style={styles.chips}>
              {available.map((p) => (
                <Pressable
                  key={p.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Add ${p.name} to group ${gi + 1}`}
                  onPress={() => onChange(groups.map((g, i) => (i === gi ? [...g, p] : g)))}
                  style={({ pressed }) => [styles.chip, pressed && styles.pressed]}>
                  <Text style={styles.chipText}>+ {p.name}</Text>
                </Pressable>
              ))}
            </View>
          ) : null}
        </View>
      ))}
      <Button title="Add a group" variant="link" onPress={() => onChange([...groups, []])} />
    </View>
  );
}

const styles = StyleSheet.create({
  editor: { gap: 6, marginTop: 8 },
  editorLabel: { fontSize: 14, fontFamily: fonts.semibold, color: colors.text },
  group: { gap: 4, paddingTop: 8, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  groupHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  groupLabel: { fontSize: 12, fontFamily: fonts.headingRegular, letterSpacing: 2, textTransform: 'uppercase', color: colors.primary },
  playerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  player: { fontSize: 16, fontFamily: fonts.body, color: colors.text },
  action: { minHeight: 44, minWidth: 44, justifyContent: 'center', alignItems: 'flex-end' },
  link: { fontSize: 15, fontFamily: fonts.semibold, color: colors.primary },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  chip: {
    minHeight: 44,
    paddingHorizontal: 14,
    justifyContent: 'center',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    backgroundColor: colors.inputBackground,
  },
  chipText: { fontSize: 16, fontFamily: fonts.body, color: colors.text },
  pressed: { opacity: 0.7 },
});
