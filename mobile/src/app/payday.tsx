import { router, useLocalSearchParams } from 'expo-router';
import { Text, View } from 'react-native';

import { categoryColors } from '@/components/category-colors';
import { CategoryTotals } from '@/components/category-totals';
import { TextButton } from '@/components/controls';
import { incomeTitle } from '@/components/entry-labels';
import { GlassCard } from '@/components/glass-card';
import { useLedger } from '@/components/ledger-provider';
import { Page } from '@/components/page';
import { PartExpenseRow } from '@/components/part-expense-row';
import { SpendingBar } from '@/components/spending-bar';
import { displayPesos } from '@/ledger/money';
import { incomeLabel } from '@/ledger/names';
import { listPaidFor, listPaydays } from '@/ledger/paydays';
import { listCategories } from '@/ledger/queries';

/** Where the income given by `id` went. */
export default function PaydayTrace() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { db } = useLedger();
  const payday = listPaydays(db).find((p) => p.id === id);
  const back = <TextButton label="Back" onPress={() => router.back()} />;
  if (!payday) {
    return (
      <Page title="Payday" action={back}>
        <Text className="font-body text-base text-ink">This income no longer exists.</Text>
      </Page>
    );
  }
  const colorOf = categoryColors(listCategories(db));
  const expenses = listPaidFor(db, id);

  return (
    <Page title={incomeTitle(payday)} action={back}>
      <View accessible className="rounded-3xl bg-accent p-5">
        <Text className="font-body-bold text-4xl text-white" adjustsFontSizeToFit numberOfLines={1}>
          {displayPesos(payday.left)}
        </Text>
        <Text className="mt-1 font-body text-base text-white">
          left of {displayPesos(payday.amount)} stored in {payday.accountName}
        </Text>
        {payday.note && <Text className="mt-1 font-body text-base text-white">{payday.note}</Text>}
      </View>

      {expenses.length === 0 ? (
        <GlassCard>
          <Text className="font-body text-base text-ink">Nothing has been spent from this yet.</Text>
        </GlassCard>
      ) : (
        <>
          <GlassCard className="gap-3">
            <SpendingBar tall totals={payday.categories} left={payday.left} colorOf={colorOf} />
            <CategoryTotals totals={payday.categories} colorOf={colorOf} />
            <View accessible className="flex-row justify-between pt-1">
              <Text className="font-body-semibold text-base text-ink">Spent</Text>
              <Text className="font-body-bold text-base text-ink">{displayPesos(payday.spent)}</Text>
            </View>
          </GlassCard>
          <GlassCard>
            <Text accessibilityRole="header" className="pb-1 font-body-semibold text-lg text-ink">
              What it paid for
            </Text>
            {expenses.map((e) => (
              <PartExpenseRow key={e.id} expense={e} />
            ))}
          </GlassCard>
        </>
      )}
      {payday.type !== 'starting_balance' && (
        <TextButton
          label={`See all ${incomeLabel(payday)} income`}
          onPress={() => router.push({ pathname: '/income-label', params: { id: payday.labelId ?? payday.type } })}
        />
      )}
      <TextButton
        label="Change this income"
        onPress={() => router.push({ pathname: '/entry', params: { id } })}
      />
    </Page>
  );
}
