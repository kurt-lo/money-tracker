import '../global.css';

import {
  Onest_400Regular,
  Onest_500Medium,
  Onest_600SemiBold,
  Onest_700Bold,
  useFonts,
} from '@expo-google-fonts/onest';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Appearance } from 'react-native';

import colors from '@/components/colors.json';
import { LedgerProvider } from '@/components/ledger-provider';

// The app is always dark, so the calendar and Android's messages are too.
Appearance.setColorScheme('dark');

export default function RootLayout() {
  const [loaded, error] = useFonts({
    Onest_400Regular,
    Onest_500Medium,
    Onest_600SemiBold,
    Onest_700Bold,
  });

  // If a font fails to load, continue with the system font.
  if (!loaded && !error) return null;

  return (
    <>
      <StatusBar style="light" />
      <LedgerProvider>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.surface.night } }} />
      </LedgerProvider>
    </>
  );
}
