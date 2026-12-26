import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { Row, TextButton } from '@/components/controls';
import { sourceLabel } from '@/components/entry-labels';
import { GlassCard } from '@/components/glass-card';
import { useLedger } from '@/components/ledger-provider';
import { Page } from '@/components/page';
import { PartExpenseRow } from '@/components/part-expense-row';
import { displayPesos } from '@/ledger/money';
import { traceExpenseLabel } from '@/ledger/paydays';
import { listCategories } from '@/ledger/queries';

const pageSize = 50;

/** Everything spent with one label, and which incomes paid for it. */
export default function ExpenseLabelTotals() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { db } = useLedger();
  const [limit, setLimit] = useState(pageSize);
  const label = listCategories(db).find((c) => c.id === id);
  const back = <TextButton label="Back" onPress={() => router.back()} />;
  if (!label) {
    return (
      <Page title="Label" action={back}>
        <Text className="font-body text-base text-ink">This label no longer exists.</Text>
      </Page>
    );
  }
  const { spent, untagged, incomes, expenses } = traceExpenseLabel(db, id);
  const heading = (text: string) => (
    <Text accessibilityRole="header" className="pb-1 font-body-semibold text-lg text-ink">
      {text}
    </Text>
  );

  return (
    <Page title={label.name} action={back}>
      {label.archived && <Text className="font-body text-base text-muted">Archived</Text>}
      {expenses.length === 0 ? (
        <GlassCard>
          <Text className="font-body text-base text-ink">Nothing has been spent with this label yet.</Text>
        </GlassCard>
      ) : (
        <>
          <View accessible className="rounded-3xl bg-accent p-5">
            <Text className="font-body-bold text-4xl text-white" adjustsFontSizeToFit numberOfLines={1}>
              {displayPesos(spent)}
            </Text>
            <Text className="mt-1 font-body text-base text-white">spent, all dates</Text>
          </View>
          <GlassCard>
            {heading('Paid for by')}
            {incomes.map(({ payday, amount }) => (
              <Row
                key={payday.id}
                title={sourceLabel(payday)}
                value={displayPesos(amount)}
                onPress={() => router.push({ pathname: '/payday', params: { id: payday.id } })}
              />
            ))}
            {untagged > 0 && (
              <Row title="Untagged" detail="Not from any payday yet" value={displayPesos(untagged)} />
            )}
          </GlassCard>
          <GlassCard>
            {heading('Expenses')}
            {expenses.slice(0, limit).map((e) => (
              <PartExpenseRow key={e.id} expense={e} />
            ))}
            {expenses.length > limit && (
              <TextButton label="Show more" onPress={() => setLimit(limit + pageSize)} />
            )}
          </GlassCard>
        </>
      )}
      {!label.isDefault && !label.archived && (
        <TextButton
          label="Change this label"
          onPress={() => router.push({ pathname: '/label-form', params: { side: 'expense', id } })}
        />
      )}
    </Page>
  );
}
