import { SplashScreen, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider, useAuth } from '@/lib/auth';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return (
    <AuthProvider>
      <RootNavigator />
      <StatusBar style="dark" />
    </AuthProvider>
  );
}

function RootNavigator() {
  const { session, isLoading, isBusy } = useAuth();

  if (isLoading) return null; // keep the splash screen up while the stored session loads
  SplashScreen.hide();

  // Stay on the auth screens while a guest join is mid-flight.
  const signedIn = !!session && !isBusy;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="(app)" />
      </Stack.Protected>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="sign-in" />
        <Stack.Screen name="join" options={{ headerShown: true, title: 'Join as guest', headerBackTitle: 'Back' }} />
      </Stack.Protected>
    </Stack>
  );
}
