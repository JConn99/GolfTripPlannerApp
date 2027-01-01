import type { PropsWithChildren, ReactNode } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, type Href } from 'expo-router';

export const colors = {
  green: '#1f6f43',
  greenDark: '#16532f',
  text: '#1a1a1a',
  muted: '#6b6b6b',
  border: '#d6d6d6',
  danger: '#b3261e',
  background: '#ffffff',
  surface: '#f4f6f4',
};

/** Pass onRefresh to enable pull-to-refresh. */
export function Screen({
  children,
  refreshing = false,
  onRefresh,
}: PropsWithChildren<{ refreshing?: boolean; onRefresh?: () => void }>) {
  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.screen}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.green} /> : undefined
          }
        >
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function Title({ children }: PropsWithChildren) {
  return <Text style={styles.title}>{children}</Text>;
}

export function Body({ children, muted }: PropsWithChildren<{ muted?: boolean }>) {
  return <Text style={[styles.body, muted && styles.muted]}>{children}</Text>;
}

export function ErrorText({ children }: PropsWithChildren) {
  if (!children) return null;
  return <Text style={styles.error}>{children}</Text>;
}

export function Field({ label, ...props }: TextInputProps & { label: string }) {
  return (
    <>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        placeholderTextColor={colors.muted}
        accessibilityLabel={label}
        {...props}
        style={[styles.input, props.multiline && styles.multiline]}
      />
    </>
  );
}

export function Button({
  title,
  onPress,
  loading,
  disabled,
  variant = 'primary',
}: {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  /** danger: a link in red, for delete/leave/remove. */
  variant?: 'primary' | 'secondary' | 'link' | 'danger';
}) {
  const inactive = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={inactive}
      style={({ pressed }) => [
        styles.button,
        variant === 'primary' && styles.primary,
        variant === 'secondary' && styles.secondary,
        (variant === 'link' || variant === 'danger') && styles.link,
        pressed && styles.pressed,
        inactive && styles.inactive,
      ]}>
      {loading ? (
        <ActivityIndicator color={variant === 'primary' ? '#fff' : colors.green} />
      ) : (
        <Text style={[styles.buttonText, variant !== 'primary' && styles.buttonTextAlt, variant === 'danger' && styles.danger]}>
          {title}
        </Text>
      )}
    </Pressable>
  );
}

/** A section heading, with an optional count: "Roster · 12". */
export function Heading({ children, count }: PropsWithChildren<{ count?: number }>) {
  return (
    <Text style={styles.heading} accessibilityRole="header">
      {children}
      {count !== undefined ? <Text style={styles.muted}> · {count}</Text> : null}
    </Text>
  );
}

export function Small({ children }: PropsWithChildren) {
  return <Text style={styles.small}>{children}</Text>;
}

/** A grouped box. accent draws a colored left edge (team color); onPress makes it tappable. */
export function Card({
  children,
  accent,
  onPress,
  disabled,
  accessibilityLabel,
}: PropsWithChildren<{ accent?: string | null; onPress?: () => void; disabled?: boolean; accessibilityLabel?: string }>) {
  const style = [styles.card, accent !== undefined && { borderLeftWidth: 5, borderLeftColor: accent ?? colors.border }];
  if (!onPress) return <View style={style}>{children}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [style, pressed && styles.pressed, disabled && styles.inactive]}>
      {children}
    </Pressable>
  );
}

export function CardTitle({ children }: PropsWithChildren) {
  return <Text style={styles.cardTitle}>{children}</Text>;
}

export function CardMeta({ children }: PropsWithChildren) {
  return <Text style={styles.cardMeta}>{children}</Text>;
}

/** A list row: title and meta on the left, an optional small action on the right. */
export function ListRow({
  title,
  meta,
  actionLabel,
  onAction,
  actionAccessibilityLabel,
  divider = true,
}: {
  divider?: boolean;
  title: ReactNode;
  meta?: string;
  actionLabel?: string;
  onAction?: () => void;
  actionAccessibilityLabel?: string;
}) {
  return (
    <View style={[styles.listRow, divider && styles.divider]}>
      <View style={styles.flex}>
        <Text style={styles.body}>{title}</Text>
        {meta ? <Text style={styles.cardMeta}>{meta}</Text> : null}
      </View>
      {actionLabel && onAction ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={actionAccessibilityLabel}
          onPress={onAction}
          hitSlop={8}
          style={({ pressed }) => [styles.rowAction, pressed && styles.pressed]}>
          <Text style={styles.buttonTextAlt}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

/** A labelled on/off switch. */
export function SwitchRow({ label, value, onValueChange }: { label: string; value: boolean; onValueChange: (v: boolean) => void }) {
  return (
    <View style={styles.switchRow}>
      <Text style={[styles.body, styles.flex]}>{label}</Text>
      <Switch value={value} onValueChange={onValueChange} trackColor={{ true: colors.green }} accessibilityLabel={label} />
    </View>
  );
}

/** Pick one option from a short list, shown as chips. */
export function OptionPicker<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string; color?: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.chips} accessibilityRole="radiogroup">
        {options.map((o) => {
          const selected = o.value === value;
          return (
            <Pressable
              key={o.value}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              accessibilityLabel={o.label}
              onPress={() => onChange(o.value)}
              style={({ pressed }) => [styles.chip, selected && styles.chipSelected, pressed && styles.pressed]}>
              {o.color ? <View style={[styles.dot, { backgroundColor: o.color }]} /> : null}
              <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{o.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </>
  );
}

/** A row of color swatches. */
export function ColorPicker({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly { name: string; hex: string }[];
  value: string;
  onChange: (hex: string) => void;
}) {
  return (
    <>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.chips} accessibilityRole="radiogroup">
        {options.map((c) => {
          const selected = c.hex === value;
          return (
            <Pressable
              key={c.hex}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              accessibilityLabel={c.name}
              onPress={() => onChange(c.hex)}
              style={[styles.swatchRing, selected && { borderColor: colors.text }]}>
              <View style={[styles.swatch, { backgroundColor: c.hex }]} />
            </Pressable>
          );
        })}
      </View>
    </>
  );
}

/** A "‹ Back" link at the top of a screen (the stacks have no native header). */
export function BackLink({ title = 'Back', fallback = '/' }: { title?: string; fallback?: Href }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      hitSlop={8}
      onPress={() => (router.canGoBack() ? router.back() : router.replace(fallback))}
      style={({ pressed }) => [styles.backLink, pressed && styles.pressed]}>
      <Text style={styles.buttonTextAlt}>‹ {title}</Text>
    </Pressable>
  );
}

export function Loading() {
  return (
    <View style={styles.loading}>
      <ActivityIndicator color={colors.green} />
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  screen: { padding: 24, gap: 12, flexGrow: 1 },
  title: { fontSize: 28, fontWeight: '700', color: colors.text, marginBottom: 4 },
  body: { fontSize: 16, color: colors.text, lineHeight: 22 },
  muted: { color: colors.muted },
  error: { color: colors.danger, fontSize: 15 },
  label: { fontSize: 14, fontWeight: '600', color: colors.text, marginTop: 8 },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 17,
    color: colors.text,
  },
  multiline: { minHeight: 96, textAlignVertical: 'top' },
  button: { borderRadius: 10, paddingVertical: 14, alignItems: 'center', justifyContent: 'center', minHeight: 50 },
  primary: { backgroundColor: colors.green },
  secondary: { borderWidth: 1, borderColor: colors.green },
  link: { minHeight: 44, paddingVertical: 8 },
  pressed: { opacity: 0.8 },
  inactive: { opacity: 0.5 },
  buttonText: { color: '#fff', fontSize: 17, fontWeight: '600' },
  buttonTextAlt: { color: colors.green, fontSize: 17, fontWeight: '600' },
  danger: { color: colors.danger },
  heading: { fontSize: 20, fontWeight: '700', color: colors.text, marginTop: 20 },
  small: { fontSize: 14, color: colors.muted, lineHeight: 20 },
  card: { backgroundColor: colors.surface, borderRadius: 12, padding: 16, gap: 4 },
  cardTitle: { fontSize: 17, fontWeight: '600', color: colors.text },
  cardMeta: { fontSize: 14, color: colors.muted },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 4,
  },
  divider: { paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  rowAction: { minHeight: 44, minWidth: 44, justifyContent: 'center', alignItems: 'flex-end' },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44, marginTop: 4 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipSelected: { borderColor: colors.green, backgroundColor: colors.surface },
  chipText: { fontSize: 16, color: colors.text },
  chipTextSelected: { color: colors.green, fontWeight: '600' },
  dot: { width: 12, height: 12, borderRadius: 6 },
  swatchRing: { padding: 3, borderRadius: 24, borderWidth: 2, borderColor: 'transparent' },
  swatch: { width: 38, height: 38, borderRadius: 19 },
  backLink: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 48 },
});
