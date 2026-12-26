import { router, useLocalSearchParams } from 'expo-router';
import { Text } from 'react-native';

import { TextButton } from '@/components/controls';
import { incomeTitle } from '@/components/entry-labels';
import { useLedger } from '@/components/ledger-provider';
import { Page } from '@/components/page';
import { IncomeTrace } from '@/components/traces';
import { incomeLabel } from '@/ledger/names';
import { listPaydays } from '@/ledger/paydays';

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

  return (
    <Page title={incomeTitle(payday)} action={back}>
      <IncomeTrace payday={payday} />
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
