import { router } from 'expo-router';
import { Text } from 'react-native';

import { AccountRow } from '@/components/account-row';
import { Row, SecondaryButton, TextButton } from '@/components/controls';
import { GlassCard } from '@/components/glass-card';
import { useLedger } from '@/components/ledger-provider';
import { Page } from '@/components/page';
import { listAccounts, listCategories } from '@/ledger/queries';

function Heading({ children }: { children: string }) {
  return (
    <Text accessibilityRole="header" className="font-body-semibold text-lg text-ink">
      {children}
    </Text>
  );
}

export default function Manage() {
  const { db } = useLedger();
  const accounts = listAccounts(db);
  const categories = listCategories(db);
  const active = accounts.filter((a) => !a.archived);
  const archivedAccounts = accounts.filter((a) => a.archived);
  const archivedCategories = categories.filter((c) => c.archived);

  return (
    <Page
      title="Accounts and categories"
      action={<TextButton label="Back" onPress={() => router.back()} />}>
      <Heading>Accounts</Heading>
      {active.length > 0 && (
        <GlassCard>
          {active.map((a) => (
            <AccountRow key={a.id} account={a} />
          ))}
        </GlassCard>
      )}
      <SecondaryButton label="Add an account" onPress={() => router.push('/account')} />

      <Heading>Categories</Heading>
      <GlassCard>
        {categories
          .filter((c) => !c.archived)
          .map((c) => (
            <Row
              key={c.id}
              title={c.name}
              detail={c.isDefault ? 'Always available' : undefined}
              onPress={
                c.isDefault
                  ? undefined
                  : () => router.push({ pathname: '/category', params: { id: c.id } })
              }
            />
          ))}
      </GlassCard>
      <SecondaryButton label="Add a category" onPress={() => router.push('/category')} />

      {archivedAccounts.length + archivedCategories.length > 0 && (
        <>
          <Heading>Archived</Heading>
          <GlassCard>
            {archivedAccounts.map((a) => (
              <Row key={a.id} title={a.name} detail="Account" />
            ))}
            {archivedCategories.map((c) => (
              <Row key={c.id} title={c.name} detail="Category" />
            ))}
          </GlassCard>
        </>
      )}
    </Page>
  );
}
