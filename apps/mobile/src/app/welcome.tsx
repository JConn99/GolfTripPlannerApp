import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { BodyOnDark, Button, colors, Eyebrow, fonts, Screen, Wordmark } from '@/components/ui';

// The app's version of the website hero (BRAND.md §5 "The look"): deep green, ivory serif, gold invitation-style label.
export default function Welcome() {
  return (
    <Screen dark>
      <Wordmark onDark />
      <View style={styles.top}>
        <Eyebrow onDark>For the group that goes every year</Eyebrow>
        <Text style={styles.tagline} accessibilityRole="header" maxFontSizeMultiplier={1.4}>
          Your golf trip, organized.
        </Text>
        <BodyOnDark muted>Plan the trip, set the teams and follow the scores, all in one place.</BodyOnDark>
      </View>
      <View style={styles.spacer} />
      <Button title="Create an account" variant="light" onPress={() => router.push('/sign-up')} />
      <Button title="Log in" variant="ghost" onPress={() => router.push('/sign-in')} />
      <BodyOnDark muted>Got a join code from your organizer?</BodyOnDark>
      <Button title="Join a trip as a guest" variant="linkLight" onPress={() => router.push('/join')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { gap: 14, marginTop: 56 },
  spacer: { flexGrow: 1, minHeight: 32 },
  tagline: { fontSize: 42, lineHeight: 50, fontFamily: fonts.headingRegular, color: colors.onDeep },
});
