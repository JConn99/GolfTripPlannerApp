import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { formatTime } from '@repo/shared';
import { colors, fonts } from './ui';

function toDate(value: string): Date {
  const [h, m] = value.split(':').map(Number);
  const d = new Date();
  d.setHours(h ?? 0, m ?? 0, 0, 0);
  return d;
}

function toValue(date: Date): string {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

/** An optional local time ("HH:MM" or ''). Empty shows "Add time"; set shows the native picker and Clear. */
export function TimeField({
  label,
  accessibilityName,
  value,
  onChange,
  suggested = '09:00',
}: {
  label: string;
  accessibilityName: string;
  value: string;
  onChange: (value: string) => void;
  suggested?: string;
}) {
  const [androidOpen, setAndroidOpen] = useState(false);

  function add() {
    onChange(suggested);
    if (Platform.OS === 'android') setAndroidOpen(true);
  }

  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      {!value ? (
        <Pressable accessibilityRole="button" accessibilityLabel={`Add ${accessibilityName}`} onPress={add} style={styles.action}>
          <Text style={styles.link}>Add time</Text>
        </Pressable>
      ) : (
        <View style={styles.value}>
          {Platform.OS === 'ios' ? (
            <DateTimePicker
              value={toDate(value)}
              mode="time"
              display="compact"
              minuteInterval={5}
              accentColor={colors.primary}
              onChange={(_event, date) => date && onChange(toValue(date))}
            />
          ) : (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${label}: ${formatTime(value)}`}
              accessibilityHint="Change time"
              onPress={() => setAndroidOpen(true)}
              style={styles.action}>
              <Text style={styles.body}>{formatTime(value)}</Text>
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
          mode="time"
          minuteInterval={5}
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
