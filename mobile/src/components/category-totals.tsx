import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import colors from '@/components/colors.json';
import { Icon } from '@/components/icon';
import type { LabelLook } from '@/components/label-icon';
import { displayPesos } from '@/ledger/money';
import type { CategoryTotal } from '@/ledger/paydays';

type Props = {
  totals: CategoryTotal[];
  lookOf: (id: string) => LabelLook;
  /** Side by side instead of one line for each. */
  compact?: boolean;
};

/** Each category with the color it has in the bar. Opens the label. */
export function CategoryTotals({ totals, lookOf, compact = false }: Props) {
  return totals.map((t) => (
    <Pressable
      key={t.categoryId}
      accessibilityRole="button"
      onPress={() => router.push({ pathname: '/expense-label', params: { id: t.categoryId } })}
      className={`min-h-[44px] flex-row items-center active:opacity-60 ${compact ? 'gap-2' : 'gap-3'}`}>
      <View className="h-3 w-3 rounded" style={{ backgroundColor: lookOf(t.categoryId).color }} />
      <Text className={`font-body text-base text-ink ${compact ? '' : 'flex-1'}`}>{t.name}</Text>
      <Text className="font-body-semibold text-base text-ink">{displayPesos(t.amount)}</Text>
      {!compact && <Icon name="next" color={colors.text.muted} size={18} />}
    </Pressable>
  ));
}
