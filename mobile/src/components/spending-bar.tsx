import { View } from 'react-native';

import type { CategoryTotal } from '@/ledger/paydays';

type Props = { totals: CategoryTotal[]; left?: number; colorOf: (id: string) => string; tall?: boolean };

/** Fills with category colors as money is spent. The pale end is what is left. */
export function SpendingBar({ totals, left = 0, colorOf, tall = false }: Props) {
  return (
    <View
      // The amounts are written beside every bar.
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className={`flex-row gap-[2px] overflow-hidden rounded-full ${tall ? 'h-6' : 'h-2.5'}`}>
      {totals.map((t) => (
        <View key={t.categoryId} style={{ flexGrow: t.amount, backgroundColor: colorOf(t.categoryId) }} />
      ))}
      {left > 0 && <View style={{ flexGrow: left, backgroundColor: 'rgba(16, 48, 42, 0.14)' }} />}
    </View>
  );
}
