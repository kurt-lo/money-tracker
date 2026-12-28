import { router, useLocalSearchParams } from 'expo-router';
import { Text } from 'react-native';

import { IconButton } from '@/components/controls';
import { listLabelIncomes } from '@/components/income-labels';
import { useLedger } from '@/components/ledger-provider';
import { Page } from '@/components/page';
import { IncomeLabelTrace } from '@/components/traces';

/** All the money that came in with one label, and what it paid for. */
export default function IncomeLabelTotals() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { db } = useLedger();
  const label = listLabelIncomes(db).find((l) => l.id === id);
  if (!label) {
    return (
      <Page title="Label" back="Back">
        <Text className="font-body text-base text-ink">This label no longer exists.</Text>
      </Page>
    );
  }

  return (
    <Page
      title={label.name}
      back="Back"
      slant="details"
      action={
        label.own && !label.archived && (
          <IconButton
            icon="edit"
            label="Change this label"
            onPress={() => router.push({ pathname: '/label-form', params: { side: 'income', id } })}
          />
        )
      }>
      {label.archived && <Text className="font-body text-base text-muted">Archived</Text>}
      <IncomeLabelTrace label={label} />
    </Page>
  );
}
