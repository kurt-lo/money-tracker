import { router, useLocalSearchParams } from 'expo-router';
import { Text } from 'react-native';

import { IconButton, TextButton } from '@/components/controls';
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
  if (!payday) {
    return (
      <Page title="Payday" back="Back">
        <Text className="font-body text-base text-ink">This income no longer exists.</Text>
      </Page>
    );
  }

  return (
    <Page
      title={incomeTitle(payday)}
      back="Back"
      slant="details"
      action={
        <IconButton
          icon="edit"
          label="Change this income"
          onPress={() => router.push({ pathname: '/entry', params: { id } })}
        />
      }>
      <IncomeTrace payday={payday} />
      {payday.type !== 'starting_balance' && (
        <TextButton
          label={`See all ${incomeLabel(payday)} income`}
          onPress={() => router.push({ pathname: '/income-label', params: { id: payday.labelId ?? payday.type } })}
        />
      )}
    </Page>
  );
}
