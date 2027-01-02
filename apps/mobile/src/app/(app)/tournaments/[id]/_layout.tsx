import { Stack } from 'expo-router';

/** A trip: the tab screens (Trip, Itinerary) plus edit screens that slide in over them. */
export default function TripLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
