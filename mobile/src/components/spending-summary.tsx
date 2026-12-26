import { Text, View } from 'react-native';

import { categoryColors } from '@/components/category-colors';
import { CategoryTotals } from '@/components/category-totals';
import { GlassCard } from '@/components/glass-card';
import { useLedger } from '@/components/ledger-provider';
import { SpendingBar } from '@/components/spending-bar';
import { rangeName } from '@/ledger/dates';
import { displayPesos } from '@/ledger/money';
import { type HistoryFilter, listAccounts, listCategories, spendingIn, totalsBy } from '@/ledger/queries';

/** What was spent in the filtered entries, by category and by account. */
export function SpendingSummary({ filter }: { filter: HistoryFilter }) {
  const { db } = useLedger();
  const spending = spendingIn(db, filter);
  const categories = listCategories(db);
  const accounts = listAccounts(db);
  const colorOf = categoryColors(categories);
  const total = spending.reduce((sum, s) => sum + s.amount, 0);
  const byCategory = totalsBy(spending, 'categoryId').map(({ id, amount }) => ({
    categoryId: id, name: categories.find((c) => c.id === id)!.name, amount,
  }));

  return (
    <GlassCard className="gap-3">
      <View accessible className="flex-row flex-wrap items-baseline justify-between gap-x-4">
        <Text className="font-body-bold text-3xl text-ink">{displayPesos(total)}</Text>
        <Text className="font-body text-base text-muted">
          spent, {filter.range ? rangeName(filter.range) : 'all dates'}
        </Text>
      </View>
      {total > 0 && (
        <>
          <SpendingBar totals={byCategory} colorOf={colorOf} />
          <CategoryTotals totals={byCategory} colorOf={colorOf} />
          <Text accessibilityRole="header" className="pt-1 font-body-semibold text-base text-ink">
            By account
          </Text>
          {totalsBy(spending, 'accountId').map(({ id, amount }) => (
            <View key={id} accessible className="flex-row justify-between gap-4">
              <Text className="shrink font-body text-base text-ink">{accounts.find((a) => a.id === id)!.name}</Text>
              <Text className="font-body-semibold text-base text-ink">{displayPesos(amount)}</Text>
            </View>
          ))}
        </>
      )}
    </GlassCard>
  );
}
