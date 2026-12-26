import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';

import { TextButton } from '@/components/controls';
import { EntryForm } from '@/components/entry-form';
import { useLedger } from '@/components/ledger-provider';
import { Page } from '@/components/page';
import { getEntry } from '@/ledger/queries';

/** Changes or deletes the entry given by `id`. */
export default function ChangeEntry() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { db } = useLedger();
  // Read once: the form keeps its own copy, and the entry is gone while closing after a delete.
  const [entry] = useState(() => getEntry(db, id));
  if (entry) return <EntryForm entry={entry} />;
  return (
    <Page title="Change entry" action={<TextButton label="Back" onPress={() => router.back()} />}>
      <Text className="font-body text-base text-ink">This entry no longer exists.</Text>
    </Page>
  );
}
