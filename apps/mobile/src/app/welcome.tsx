import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Body, Button, colors, fonts, Screen, Wordmark } from '@/components/ui';

export default function Welcome() {
  return (
    <Screen>
      <Wordmark large />
      <Text style={styles.tagline}>Your golf trip, organized.</Text>
      <Body muted>Plan the trip, set the teams and follow the scores, all in one place.</Body>
      <View style={styles.spacer} />
      <Button title="Create an account" onPress={() => router.push('/sign-up')} />
      <Button title="Log in" variant="secondary" onPress={() => router.push('/sign-in')} />
      <Body muted>Got a join code from your organizer?</Body>
      <Button title="Join a trip as a guest" variant="link" onPress={() => router.push('/join')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  spacer: { flexGrow: 1, minHeight: 24 },
  tagline: { fontSize: 22, lineHeight: 29, fontFamily: fonts.headingRegular, color: colors.primary },
});
