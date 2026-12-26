import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { sourceLabel } from '@/components/entry-labels';
import { SpendingBar } from '@/components/spending-bar';
import { displayPesos } from '@/ledger/money';
import type { Payday } from '@/ledger/paydays';

/** One income with its bar. Opens its trace. */
export function PaydayStrip({ payday, colorOf }: { payday: Payday; colorOf: (id: string) => string }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push({ pathname: '/payday', params: { id: payday.id } })}
      className="min-h-[56px] justify-center gap-2 py-2 active:opacity-60">
      <View className="flex-row items-center justify-between gap-4">
        <Text className="shrink font-body-medium text-base text-ink">{sourceLabel(payday)}</Text>
        <Text className="font-body text-sm text-muted">
          <Text className="font-body-semibold text-base text-ink">{displayPesos(payday.left)}</Text>
          {` left of ${displayPesos(payday.amount)}`}
        </Text>
      </View>
      <SpendingBar totals={payday.categories} left={payday.left} colorOf={colorOf} />
    </Pressable>
  );
}
