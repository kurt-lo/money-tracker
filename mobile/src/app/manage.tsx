import { router } from 'expo-router';
import { Text } from 'react-native';

import { AccountRow } from '@/components/account-row';
import { Row, SecondaryButton, TextButton } from '@/components/controls';
import { incomeTypes } from '@/components/entry-labels';
import { GlassCard } from '@/components/glass-card';
import { useLedger } from '@/components/ledger-provider';
import { Page } from '@/components/page';
import type { LabelSide } from '@/ledger/labels';
import { listAccounts, listCategories, listIncomeLabels } from '@/ledger/queries';

type Label = { id: string; name: string; own: boolean; archived: boolean };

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
  const active = accounts.filter((a) => !a.archived);
  const archivedAccounts = accounts.filter((a) => a.archived);
  const labels: Record<LabelSide, Label[]> = {
    income: [
      ...incomeTypes.map((t) => ({ id: t.value, name: t.label, own: false, archived: false })),
      ...listIncomeLabels(db).map((l) => ({ ...l, own: true })),
    ],
    expense: listCategories(db).map((c) => ({ ...c, own: !c.isDefault })),
  };
  const archivedLabels = { income: labels.income.filter((l) => l.archived), expense: labels.expense.filter((l) => l.archived) };

  const labelRow = (side: LabelSide, label: Label, detail?: string) => (
    <Row
      key={label.id}
      title={label.name}
      detail={detail}
      onPress={() =>
        router.push({ pathname: side === 'income' ? '/income-label' : '/expense-label', params: { id: label.id } })}
    />
  );
  const labelCard = (side: LabelSide) => (
    <>
      <GlassCard>
        {labels[side].filter((l) => !l.archived).map((l) => labelRow(side, l, l.own ? undefined : 'Always available'))}
      </GlassCard>
      <SecondaryButton
        label={`Add an ${side} label`}
        onPress={() => router.push({ pathname: '/label-form', params: { side } })}
      />
    </>
  );

  return (
    <Page title="Accounts and labels" action={<TextButton label="Back" onPress={() => router.back()} />}>
      <Heading>Accounts</Heading>
      {active.length > 0 && (
        <GlassCard>
          {active.map((a) => (
            <AccountRow key={a.id} account={a} />
          ))}
        </GlassCard>
      )}
      <SecondaryButton label="Add an account" onPress={() => router.push('/account')} />

      <Heading>Income labels</Heading>
      {labelCard('income')}
      <Heading>Expense labels</Heading>
      {labelCard('expense')}

      {archivedAccounts.length + archivedLabels.income.length + archivedLabels.expense.length > 0 && (
        <>
          <Heading>Archived</Heading>
          <GlassCard>
            {archivedAccounts.map((a) => (
              <Row key={a.id} title={a.name} detail="Account" />
            ))}
            {archivedLabels.income.map((l) => labelRow('income', l, 'Income label'))}
            {archivedLabels.expense.map((l) => labelRow('expense', l, 'Expense label'))}
          </GlassCard>
        </>
      )}
    </Page>
  );
}
