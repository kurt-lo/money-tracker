import { router, useLocalSearchParams } from 'expo-router';
import { Text } from 'react-native';

import { IconButton } from '@/components/controls';
import { useLedger } from '@/components/ledger-provider';
import { Page } from '@/components/page';
import { ExpenseLabelTrace } from '@/components/traces';
import { listCategories } from '@/ledger/queries';

/** Everything spent with one label, and which incomes paid for it. */
export default function ExpenseLabelTotals() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { db } = useLedger();
  const label = listCategories(db).find((c) => c.id === id);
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
        !label.isDefault && !label.archived && (
          <IconButton
            icon="edit"
            label="Change this label"
            onPress={() => router.push({ pathname: '/label-form', params: { side: 'expense', id } })}
          />
        )
      }>
      {label.archived && <Text className="font-body text-base text-muted">Archived</Text>}
      <ExpenseLabelTrace id={id} />
    </Page>
  );
}
