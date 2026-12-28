import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import colors from '@/components/colors.json';
import { sourceLabel } from '@/components/entry-labels';
import { GlassCard } from '@/components/glass-card';
import { Icon } from '@/components/icon';
import type { LabelLook } from '@/components/label-icon';
import { SpendingBar } from '@/components/spending-bar';
import { displayPesos } from '@/ledger/money';
import type { Payday } from '@/ledger/paydays';

type Props = { payday: Payday; lookOf: (id: string) => LabelLook };
const open = (id: string) => router.push({ pathname: '/payday', params: { id } });

/** One income with its bar. Opens its trace. */
export function PaydayStrip({ payday, lookOf }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => open(payday.id)}
      className="min-h-[56px] justify-center gap-2 py-2 active:opacity-60">
      <View className="flex-row flex-wrap items-center justify-between gap-x-4">
        <Text className="shrink font-body-medium text-base text-ink">{sourceLabel(payday)}</Text>
        <Text className="font-body text-sm text-muted">
          <Text className="font-body-semibold text-base text-ink">{displayPesos(payday.left)}</Text>
          {` left of ${displayPesos(payday.amount)}`}
        </Text>
      </View>
      <SpendingBar totals={payday.categories} left={payday.left} lookOf={lookOf} />
    </Pressable>
  );
}

/** The same on its own panel, with a larger amount. */
export function PaydayCard({ payday, lookOf }: Props) {
  return (
    <Pressable accessibilityRole="button" onPress={() => open(payday.id)} className="active:opacity-70">
      <GlassCard className="gap-1">
        <View className="flex-row items-center justify-between gap-4">
          <Text className="shrink font-body-semibold text-base text-ink">{sourceLabel(payday)}</Text>
          <Icon name="next" color={colors.text.muted} size={18} />
        </View>
        <View className="flex-row flex-wrap items-baseline justify-between gap-x-4 pb-2">
          <Text className="font-body-bold text-2xl text-ink">{displayPesos(payday.left)}</Text>
          <Text className="font-body text-sm text-muted">{` left of ${displayPesos(payday.amount)}`}</Text>
        </View>
        <SpendingBar tall totals={payday.categories} left={payday.left} lookOf={lookOf} />
      </GlassCard>
    </Pressable>
  );
}
