import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { AccountRow } from '@/components/account-row';
import { Heading, IconTile, LabelTile, Row, Rows, TextButton } from '@/components/controls';
import { incomeTypes } from '@/components/entry-labels';
import { GlassCard } from '@/components/glass-card';
import { incomeLook, LabelIcon, labelLooks } from '@/components/label-icon';
import { useLedger } from '@/components/ledger-provider';
import { Page } from '@/components/page';
import type { LabelSide } from '@/ledger/labels';
import { listAccounts, listCategories, listIncomeLabels } from '@/ledger/queries';

export default function Manage() {
  const { db } = useLedger();
  const accounts = listAccounts(db);
  const active = accounts.filter((a) => !a.archived);
  const archivedAccounts = accounts.filter((a) => a.archived);
  const categories = listCategories(db);
  const lookOf = labelLooks(categories);
  const incomeLabels = [
    ...incomeTypes.map((t) => ({ id: t.value as string, name: t.label, archived: false, own: false })),
    ...listIncomeLabels(db).map((l) => ({ ...l, own: true })),
  ];
  const labels = {
    income: incomeLabels.map((l) => ({ ...l, look: incomeLook(l.own, l.name) })),
    expense: categories.map((c) => ({ ...c, look: lookOf(c.id) })),
  };
  const archivedLabels = (['income', 'expense'] as const).flatMap((side) =>
    labels[side].filter((l) => l.archived).map((l) => ({ ...l, side })));

  const openLabel = (side: LabelSide, id: string) =>
    router.push({ pathname: side === 'income' ? '/income-label' : '/expense-label', params: { id } });
  const labelGroup = (side: LabelSide, title: string) => (
    <View className="gap-2">
      <Heading text={title}>
        <TextButton
          label="Add label"
          name={`Add an ${side} label`}
          onPress={() => router.push({ pathname: '/label-form', params: { side } })}
        />
      </Heading>
      <View className="flex-row flex-wrap gap-y-3">
        {labels[side].filter((l) => !l.archived).map((l) => (
          <LabelTile key={l.id} label={l.name} look={l.look} onPress={() => openLabel(side, l.id)} />
        ))}
      </View>
    </View>
  );

  return (
    <Page title="Accounts and labels" back="Back">
      <View>
        <Heading text="Accounts">
          <TextButton label="Add account" name="Add an account" onPress={() => router.push('/account')} />
        </Heading>
        {active.length === 0 && <Text className="font-body text-base text-muted">No accounts yet.</Text>}
        <Rows>
          {active.map((a) => (
            <AccountRow key={a.id} account={a} />
          ))}
        </Rows>
      </View>
      {labelGroup('income', 'Income labels')}
      {labelGroup('expense', 'Expense labels')}

      <GlassCard className="py-2">
        <Row
          arrow
          icon={<IconTile name="backup" />}
          title="Backup and restore"
          detail="Keep a copy outside this phone"
          onPress={() => router.push('/backup')}
        />
      </GlassCard>

      {archivedAccounts.length + archivedLabels.length > 0 && (
        <View className="gap-1">
          <Heading text="Archived" />
          <Rows>
            {archivedAccounts.map((a) => (
              <Row key={a.id} icon={<IconTile name={a.kind} />} title={a.name} detail="Account" />
            ))}
            {archivedLabels.map((l) => (
              <Row
                key={l.id}
                arrow
                icon={<LabelIcon look={l.look} />}
                title={l.name}
                detail={l.side === 'income' ? 'Income label' : 'Expense label'}
                onPress={() => openLabel(l.side, l.id)}
              />
            ))}
          </Rows>
        </View>
      )}
    </Page>
  );
}
