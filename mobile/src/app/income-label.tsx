import { router, useLocalSearchParams } from 'expo-router';
import { Text, View } from 'react-native';

import { categoryColors } from '@/components/category-colors';
import { CategoryTotals } from '@/components/category-totals';
import { TextButton } from '@/components/controls';
import { GlassCard } from '@/components/glass-card';
import { listLabelIncomes } from '@/components/income-labels';
import { useLedger } from '@/components/ledger-provider';
import { Page } from '@/components/page';
import { PaydayStrip } from '@/components/payday-strip';
import { SpendingBar } from '@/components/spending-bar';
import { displayPesos } from '@/ledger/money';
import { listCategories } from '@/ledger/queries';

/** All the money that came in with one label, and what it paid for. */
export default function IncomeLabelTotals() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { db } = useLedger();
  const label = listLabelIncomes(db).find((l) => l.id === id);
  const back = <TextButton label="Back" onPress={() => router.back()} />;
  if (!label) {
    return (
      <Page title="Label" action={back}>
        <Text className="font-body text-base text-ink">This label no longer exists.</Text>
      </Page>
    );
  }
  const colorOf = categoryColors(listCategories(db));

  return (
    <Page title={label.name} action={back}>
      {label.archived && <Text className="font-body text-base text-muted">Archived</Text>}
      {label.paydays.length === 0 ? (
        <GlassCard>
          <Text className="font-body text-base text-ink">No money has come in with this label yet.</Text>
        </GlassCard>
      ) : (
        <>
          <View accessible className="rounded-3xl bg-accent p-5">
            <Text className="font-body-bold text-4xl text-white" adjustsFontSizeToFit numberOfLines={1}>
              {displayPesos(label.left)}
            </Text>
            <Text className="mt-1 font-body text-base text-white">
              left of {displayPesos(label.amount)} that came in
            </Text>
          </View>
          <GlassCard className="gap-1">
            <SpendingBar tall totals={label.categories} left={label.left} colorOf={colorOf} />
            <CategoryTotals totals={label.categories} colorOf={colorOf} />
            <View accessible className="flex-row justify-between pt-1">
              <Text className="font-body-semibold text-base text-ink">Spent</Text>
              <Text className="font-body-bold text-base text-ink">{displayPesos(label.spent)}</Text>
            </View>
          </GlassCard>
          <GlassCard>
            <Text accessibilityRole="header" className="pb-1 font-body-semibold text-lg text-ink">
              Money that came in
            </Text>
            {[...label.paydays].reverse().map((p) => (
              <PaydayStrip key={p.id} payday={p} colorOf={colorOf} />
            ))}
          </GlassCard>
        </>
      )}
      {label.own && !label.archived && (
        <TextButton
          label="Change this label"
          onPress={() => router.push({ pathname: '/label-form', params: { side: 'income', id } })}
        />
      )}
    </Page>
  );
}
