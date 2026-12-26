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

import { LedgerProvider } from '@/components/ledger-provider';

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
      <StatusBar style="dark" />
      <LedgerProvider>
        <Stack screenOptions={{ headerShown: false }} />
      </LedgerProvider>
    </>
  );
}
