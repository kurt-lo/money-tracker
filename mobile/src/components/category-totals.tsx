import { Text, View } from 'react-native';

import type { CategoryTotal } from '@/ledger/paydays';
import { displayPesos } from '@/ledger/money';

/** One line for each category, with the color it has in the bar. */
export function CategoryTotals({ totals, colorOf }: { totals: CategoryTotal[]; colorOf: (id: string) => string }) {
  return totals.map((t) => (
    <View key={t.categoryId} accessible className="flex-row items-center gap-3">
      <View className="h-3 w-3 rounded-full" style={{ backgroundColor: colorOf(t.categoryId) }} />
      <Text className="flex-1 font-body text-base text-ink">{t.name}</Text>
      <Text className="font-body-semibold text-base text-ink">{displayPesos(t.amount)}</Text>
    </View>
  ));
}
