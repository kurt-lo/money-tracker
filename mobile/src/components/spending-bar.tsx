import { View } from 'react-native';

import type { LabelLook } from '@/components/label-icon';
import type { CategoryTotal } from '@/ledger/paydays';

type Props = { totals: CategoryTotal[]; left?: number; lookOf: (id: string) => LabelLook; tall?: boolean };

/** Fills with category colors as money is spent. The dark end is what is left. */
export function SpendingBar({ totals, left = 0, lookOf, tall = false }: Props) {
  return (
    <View
      // The amounts are written beside every bar.
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className={`flex-row gap-[2px] overflow-hidden rounded-full bg-well ${tall ? 'h-3.5' : 'h-2.5'}`}>
      {totals.map((t) => (
        <View key={t.categoryId} style={{ flexGrow: t.amount, backgroundColor: lookOf(t.categoryId).color }} />
      ))}
      {left > 0 && <View style={{ flexGrow: left }} />}
    </View>
  );
}
