import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GlassCard } from '@/components/glass-card';
import { Screen } from '@/components/screen';

export default function Home() {
  return (
    <Screen>
      <SafeAreaView style={{ flex: 1 }}>
        <View className="gap-4 px-5 pt-8">
          <Text accessibilityRole="header" className="font-bold text-2xl text-ink">
            Money Tracker
          </Text>
          <GlassCard>
            <Text className="font-semibold text-lg text-ink">Setup works</Text>
            <Text className="mt-1 font-body text-base text-muted">
              Accounts and entries will appear here once they are built.
            </Text>
          </GlassCard>
        </View>
      </SafeAreaView>
    </Screen>
  );
}
