import { Text, type ColorValue } from 'react-native';
import { Tabs, useLocalSearchParams } from 'expo-router';
import { colors, fonts } from '@/components/ui';

/** Serif-capital tab label that scales with the user's text size, capped so it never wraps. */
function TabLabel({ title, color }: { title: string; color: ColorValue }) {
  return (
    <Text
      maxFontSizeMultiplier={1.6}
      numberOfLines={1}
      style={{ fontFamily: fonts.headingRegular, fontSize: 13, letterSpacing: 2, textTransform: 'uppercase', color }}>
      {title}
    </Text>
  );
}

/**
 * The trip's sections as a bottom tab bar. Text-only labels in serif capitals (a printed feel, no icons),
 * ivory like the pages, green when selected (BRAND.md §5).
 */
export default function TripTabs() {
  // Tapping a tab switches screens without passing params, so each tab links with the trip id
  // (otherwise the Itinerary tab opens with no id and shows "Trip not found").
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: colors.background, borderTopColor: colors.border },
        tabBarIconStyle: { display: 'none' },
        tabBarItemStyle: { justifyContent: 'center' },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Trip',
          href: { pathname: '/tournaments/[id]', params: { id } },
          tabBarLabel: ({ color }) => <TabLabel title="Trip" color={color} />,
        }}
      />
      <Tabs.Screen
        name="itinerary"
        options={{
          title: 'Itinerary',
          href: { pathname: '/tournaments/[id]/itinerary', params: { id } },
          tabBarLabel: ({ color }) => <TabLabel title="Itinerary" color={color} />,
        }}
      />
    </Tabs>
  );
}
