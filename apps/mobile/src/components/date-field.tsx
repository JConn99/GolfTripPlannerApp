import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { colors, fonts } from './ui';

/** yyyy-mm-dd (as stored) → a local Date at midnight. */
function toDate(value: string): Date {
  const [y, m, d] = value.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** A local Date → yyyy-mm-dd. */
function toValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function display(value: string): string {
  return toDate(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

/**
 * An optional date. Empty shows "Add date"; set shows the native picker and a
 * Clear link. value is yyyy-mm-dd or ''. suggested is where the picker starts
 * when adding (e.g. the start date, for the end date).
 */
export function DateField({
  label,
  value,
  onChange,
  accessibilityName,
  minimum,
  suggested,
}: {
  label: string;
  /** What screen readers call it, e.g. "start date". */
  accessibilityName: string;
  value: string;
  onChange: (value: string) => void;
  minimum?: string;
  suggested?: string;
}) {
  // Android shows the picker as a dialog, opened on demand.
  const [androidOpen, setAndroidOpen] = useState(false);
  const minDate = minimum ? toDate(minimum) : undefined;

  function add() {
    const start = suggested || minimum || toValue(new Date());
    onChange(start);
    if (Platform.OS === 'android') setAndroidOpen(true);
  }

  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      {!value ? (
        <Pressable accessibilityRole="button" accessibilityLabel={`Add ${accessibilityName}`} onPress={add} style={styles.action}>
          <Text style={styles.link}>Add date</Text>
        </Pressable>
      ) : (
        <View style={styles.value}>
          {Platform.OS === 'ios' ? (
            <DateTimePicker
              value={toDate(value)}
              mode="date"
              display="compact"
              minimumDate={minDate}
              accentColor={colors.primary}
              onChange={(_event, date) => date && onChange(toValue(date))}
            />
          ) : (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${label}: ${display(value)}`}
              accessibilityHint="Change date"
              onPress={() => setAndroidOpen(true)}
              style={styles.action}>
              <Text style={styles.body}>{display(value)}</Text>
            </Pressable>
          )}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Clear ${accessibilityName}`}
            onPress={() => onChange('')}
            style={styles.action}>
            <Text style={styles.link}>Clear</Text>
          </Pressable>
        </View>
      )}
      {Platform.OS === 'android' && androidOpen && value ? (
        <DateTimePicker
          value={toDate(value)}
          mode="date"
          minimumDate={minDate}
          onChange={(event, date) => {
            setAndroidOpen(false);
            if (event.type === 'set' && date) onChange(toValue(date));
          }}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 48, marginTop: 4 },
  label: { fontSize: 16, fontFamily: fonts.semibold, color: colors.text },
  value: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  action: { minHeight: 44, minWidth: 44, justifyContent: 'center', alignItems: 'center' },
  link: { fontSize: 17, fontFamily: fonts.semibold, color: colors.primary },
  body: { fontSize: 17, fontFamily: fonts.body, color: colors.text },
});
