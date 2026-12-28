import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { CategoryTotals } from '@/components/category-totals';
import { Heading, IconTile, Row, Rows, TextButton } from '@/components/controls';
import { sourceLabel } from '@/components/entry-labels';
import { GlassCard } from '@/components/glass-card';
import type { listLabelIncomes } from '@/components/income-labels';
import { type LabelLook, labelLooks } from '@/components/label-icon';
import { useLedger } from '@/components/ledger-provider';
import { slantTextWidth } from '@/components/page';
import { PartExpenseRow } from '@/components/part-expense-row';
import { PaydayStrip } from '@/components/payday-strip';
import { SpendingBar } from '@/components/spending-bar';
import { displayPesos } from '@/ledger/money';
import { type CategoryTotal, listPaidFor, type PartExpense, type Payday, traceExpenseLabel } from '@/ledger/paydays';
import { listCategories } from '@/ledger/queries';

const pageSize = 50;

/** The main amount of a trace. It keeps to the left, clear of the slanted shape. */
function Main({ amount, lines }: { amount: number; lines: (string | null)[] }) {
  return (
    <View accessible className="py-2" style={{ width: slantTextWidth }}>
      <Text className="font-body-bold text-5xl text-ink" adjustsFontSizeToFit numberOfLines={1}>
        {displayPesos(amount)}
      </Text>
      {lines.map((line) => line && (
        <Text key={line} className="mt-1 font-body text-base text-ink">
          {line}
        </Text>
      ))}
    </View>
  );
}

type SpentCardProps = { spent: number; left: number; totals: CategoryTotal[]; lookOf: (id: string) => LabelLook };

/** What was spent from some money, by label. */
function SpentCard({ spent, left, totals, lookOf }: SpentCardProps) {
  return (
    <GlassCard>
      <SpendingBar tall totals={totals} left={left} lookOf={lookOf} />
      <View className="pt-2">
        <CategoryTotals totals={totals} lookOf={lookOf} />
      </View>
      <View accessible className="mt-1 flex-row items-center justify-between border-t border-edge pt-3">
        <Text className="font-body-semibold text-base text-ink">Spent</Text>
        <Text className="font-body-bold text-xl text-accent">{displayPesos(spent)}</Text>
      </View>
    </GlassCard>
  );
}

type ExpensesProps = { title: string; expenses: PartExpense[]; lookOf: (id: string) => LabelLook };

/** Expenses, a part at a time so a long list opens quickly. */
function Expenses({ title, expenses, lookOf }: ExpensesProps) {
  const [limit, setLimit] = useState(pageSize);
  return (
    <View className="gap-1">
      <Heading text={title} />
      <Rows>
        {expenses.slice(0, limit).map((e) => (
          <PartExpenseRow key={e.id} expense={e} lookOf={lookOf} />
        ))}
      </Rows>
      {expenses.length > limit && <TextButton label="Show more" onPress={() => setLimit(limit + pageSize)} />}
    </View>
  );
}

const Empty = ({ text }: { text: string }) => (
  <GlassCard>
    <Text className="font-body text-base text-ink">{text}</Text>
  </GlassCard>
);

/** What is left of one income and what it paid for. */
export function IncomeTrace({ payday }: { payday: Payday }) {
  const { db } = useLedger();
  const lookOf = labelLooks(listCategories(db));
  const expenses = listPaidFor(db, payday.id);

  return (
    <>
      <Main
        amount={payday.left}
        lines={[`left of ${displayPesos(payday.amount)} stored in ${payday.accountName}`, payday.note]}
      />
      {expenses.length === 0 ? (
        <Empty text="Nothing has been spent from this yet." />
      ) : (
        <>
          <SpentCard spent={payday.spent} left={payday.left} totals={payday.categories} lookOf={lookOf} />
          <Expenses title="What it paid for" expenses={expenses} lookOf={lookOf} />
        </>
      )}
    </>
  );
}

/** What is left of all the money with one label, and what it paid for. */
export function IncomeLabelTrace({ label }: { label: ReturnType<typeof listLabelIncomes>[number] }) {
  const { db } = useLedger();
  const lookOf = labelLooks(listCategories(db));

  if (label.paydays.length === 0) return <Empty text="No money has come in with this label yet." />;
  return (
    <>
      <Main amount={label.left} lines={[`left of ${displayPesos(label.amount)} that came in`]} />
      <SpentCard spent={label.spent} left={label.left} totals={label.categories} lookOf={lookOf} />
      <GlassCard>
        <Heading text="Money that came in" />
        {[...label.paydays].reverse().map((p) => (
          <PaydayStrip key={p.id} payday={p} lookOf={lookOf} />
        ))}
      </GlassCard>
    </>
  );
}

/** What was spent with one label, and which incomes paid for it. */
export function ExpenseLabelTrace({ id }: { id: string }) {
  const { db } = useLedger();
  const lookOf = labelLooks(listCategories(db));
  const { spent, untagged, incomes, expenses } = traceExpenseLabel(db, id);

  if (expenses.length === 0) return <Empty text="Nothing has been spent with this label yet." />;
  return (
    <>
      <Main amount={spent} lines={['spent, all dates']} />
      <GlassCard className="pb-2">
        <Heading text="Paid for by" />
        <Rows>
          {incomes.map(({ payday, amount }) => (
            <Row
              key={payday.id}
              arrow
              title={sourceLabel(payday)}
              value={displayPesos(amount)}
              onPress={() => router.push({ pathname: '/payday', params: { id: payday.id } })}
            />
          ))}
          {untagged > 0 && (
            <Row title="Untagged" detail="Not from any payday yet" value={displayPesos(untagged)} />
          )}
        </Rows>
      </GlassCard>
      <Expenses title="Expenses" expenses={expenses} lookOf={lookOf} />
    </>
  );
}

/** Spending that has no income yet. Opens the list. */
export function UntaggedRow({ amount }: { amount: number }) {
  return (
    <Row
      arrow
      icon={<IconTile name="untagged" />}
      title="Untagged spending"
      detail="Not from any payday yet"
      value={displayPesos(amount)}
      onPress={() => router.push('/untagged')}
    />
  );
}
