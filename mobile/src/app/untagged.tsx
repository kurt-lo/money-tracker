import { router } from 'expo-router';
import { Text } from 'react-native';

import { TextButton } from '@/components/controls';
import { GlassCard } from '@/components/glass-card';
import { useLedger } from '@/components/ledger-provider';
import { Page } from '@/components/page';
import { PartExpenseRow } from '@/components/part-expense-row';
import { listUntagged } from '@/ledger/paydays';

/** Expenses that still need an income. */
export default function Untagged() {
  const { db } = useLedger();
  const expenses = listUntagged(db);
  return (
    <Page title="Untagged spending" action={<TextButton label="Back" onPress={() => router.back()} />}>
      <GlassCard>
        <Text className="pb-1 font-body text-base text-muted">
          {expenses.length > 0
            ? 'Tap an expense and choose where it came from.'
            : 'Every expense has a payday.'}
        </Text>
        {expenses.map((e) => (
          <PartExpenseRow key={e.id} expense={e} />
        ))}
      </GlassCard>
    </Page>
  );
}
