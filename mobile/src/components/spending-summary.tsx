import { Text, View } from 'react-native';

import { CategoryTotals } from '@/components/category-totals';
import { labelLooks } from '@/components/label-icon';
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
  const lookOf = labelLooks(categories);
  const total = spending.reduce((sum, s) => sum + s.amount, 0);
  const byCategory = totalsBy(spending, 'categoryId').map(({ id, amount }) => ({
    categoryId: id, name: categories.find((c) => c.id === id)!.name, amount,
  }));

  return (
    <View className="gap-2">
      <View accessible className="flex-row flex-wrap items-baseline justify-between gap-x-4">
        <Text className="font-body-bold text-3xl text-ink">{displayPesos(total)}</Text>
        <Text className="font-body text-base text-muted">
          spent, {filter.range ? rangeName(filter.range) : 'all dates'}
        </Text>
      </View>
      {total > 0 && (
        <>
          <SpendingBar totals={byCategory} lookOf={lookOf} />
          <View className="flex-row flex-wrap gap-x-5">
            <CategoryTotals compact totals={byCategory} lookOf={lookOf} />
          </View>
          <Text accessibilityRole="header" className="font-body-semibold text-base text-ink">
            By account
          </Text>
          <View className="flex-row flex-wrap gap-x-5 gap-y-1">
            {totalsBy(spending, 'accountId').map(({ id, amount }) => (
              <View key={id} accessible className="flex-row gap-2">
                <Text className="font-body text-base text-muted">{accounts.find((a) => a.id === id)!.name}</Text>
                <Text className="font-body-semibold text-base text-ink">{displayPesos(amount)}</Text>
              </View>
            ))}
          </View>
        </>
      )}
    </View>
  );
}
