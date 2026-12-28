import { Text, View } from 'react-native';

import { Rows } from '@/components/controls';
import { labelLooks } from '@/components/label-icon';
import { useLedger } from '@/components/ledger-provider';
import { Page } from '@/components/page';
import { PartExpenseRow } from '@/components/part-expense-row';
import { listUntagged } from '@/ledger/paydays';
import { listCategories } from '@/ledger/queries';

/** Expenses that still need an income. */
export default function Untagged() {
  const { db } = useLedger();
  const expenses = listUntagged(db);
  const lookOf = labelLooks(listCategories(db));
  return (
    <Page title="Untagged spending" back="Back">
      <Text className="font-body text-base text-muted">
        {expenses.length > 0 ? 'Tap an expense and choose where it came from.' : 'Every expense has a payday.'}
      </Text>
      <View>
        <Rows>
          {expenses.map((e) => (
            <PartExpenseRow key={e.id} expense={e} lookOf={lookOf} />
          ))}
        </Rows>
      </View>
    </Page>
  );
}
