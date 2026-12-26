import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { categoryColors } from '@/components/category-colors';
import { CategoryTotals } from '@/components/category-totals';
import { Row, TextButton } from '@/components/controls';
import { sourceLabel } from '@/components/entry-labels';
import { GlassCard } from '@/components/glass-card';
import type { listLabelIncomes } from '@/components/income-labels';
import { useLedger } from '@/components/ledger-provider';
import { PartExpenseRow } from '@/components/part-expense-row';
import { PaydayStrip } from '@/components/payday-strip';
import { SpendingBar } from '@/components/spending-bar';
import { displayPesos } from '@/ledger/money';
import { listPaidFor, type Payday, traceExpenseLabel } from '@/ledger/paydays';
import { listCategories } from '@/ledger/queries';

const pageSize = 50;

function Heading({ text }: { text: string }) {
  return (
    <Text accessibilityRole="header" className="pb-1 font-body-semibold text-lg text-ink">
      {text}
    </Text>
  );
}

/** What is left of one income and what it paid for. */
export function IncomeTrace({ payday }: { payday: Payday }) {
  const { db } = useLedger();
  const colorOf = categoryColors(listCategories(db));
  const expenses = listPaidFor(db, payday.id);

  return (
    <>
      <View accessible className="rounded-3xl bg-accent p-5">
        <Text className="font-body-bold text-4xl text-white" adjustsFontSizeToFit numberOfLines={1}>
          {displayPesos(payday.left)}
        </Text>
        <Text className="mt-1 font-body text-base text-white">
          left of {displayPesos(payday.amount)} stored in {payday.accountName}
        </Text>
        {payday.note && <Text className="mt-1 font-body text-base text-white">{payday.note}</Text>}
      </View>

      {expenses.length === 0 ? (
        <GlassCard>
          <Text className="font-body text-base text-ink">Nothing has been spent from this yet.</Text>
        </GlassCard>
      ) : (
        <>
          <GlassCard className="gap-3">
            <SpendingBar tall totals={payday.categories} left={payday.left} colorOf={colorOf} />
            <CategoryTotals totals={payday.categories} colorOf={colorOf} />
            <View accessible className="flex-row justify-between pt-1">
              <Text className="font-body-semibold text-base text-ink">Spent</Text>
              <Text className="font-body-bold text-base text-ink">{displayPesos(payday.spent)}</Text>
            </View>
          </GlassCard>
          <GlassCard>
            <Heading text="What it paid for" />
            {expenses.map((e) => (
              <PartExpenseRow key={e.id} expense={e} />
            ))}
          </GlassCard>
        </>
      )}
    </>
  );
}

/** What is left of all the money with one label, and what it paid for. */
export function IncomeLabelTrace({ label }: { label: ReturnType<typeof listLabelIncomes>[number] }) {
  const { db } = useLedger();
  const colorOf = categoryColors(listCategories(db));

  return label.paydays.length === 0 ? (
    <GlassCard>
      <Text className="font-body text-base text-ink">No money has come in with this label yet.</Text>
    </GlassCard>
  ) : (
    <>
      <View accessible className="rounded-3xl bg-accent p-5">
        <Text className="font-body-bold text-4xl text-white" adjustsFontSizeToFit numberOfLines={1}>
          {displayPesos(label.left)}
        </Text>
        <Text className="mt-1 font-body text-base text-white">
          left of {displayPesos(label.amount)} that came in
        </Text>
      </View>
      <GlassCard className="gap-1">
        <SpendingBar tall totals={label.categories} left={label.left} colorOf={colorOf} />
        <CategoryTotals totals={label.categories} colorOf={colorOf} />
        <View accessible className="flex-row justify-between pt-1">
          <Text className="font-body-semibold text-base text-ink">Spent</Text>
          <Text className="font-body-bold text-base text-ink">{displayPesos(label.spent)}</Text>
        </View>
      </GlassCard>
      <GlassCard>
        <Heading text="Money that came in" />
        {[...label.paydays].reverse().map((p) => (
          <PaydayStrip key={p.id} payday={p} colorOf={colorOf} />
        ))}
      </GlassCard>
    </>
  );
}

/** What was spent with one label, and which incomes paid for it. */
export function ExpenseLabelTrace({ id }: { id: string }) {
  const { db } = useLedger();
  const [limit, setLimit] = useState(pageSize);
  const { spent, untagged, incomes, expenses } = traceExpenseLabel(db, id);

  return expenses.length === 0 ? (
    <GlassCard>
      <Text className="font-body text-base text-ink">Nothing has been spent with this label yet.</Text>
    </GlassCard>
  ) : (
    <>
      <View accessible className="rounded-3xl bg-accent p-5">
        <Text className="font-body-bold text-4xl text-white" adjustsFontSizeToFit numberOfLines={1}>
          {displayPesos(spent)}
        </Text>
        <Text className="mt-1 font-body text-base text-white">spent, all dates</Text>
      </View>
      <GlassCard>
        <Heading text="Paid for by" />
        {incomes.map(({ payday, amount }) => (
          <Row
            key={payday.id}
            title={sourceLabel(payday)}
            value={displayPesos(amount)}
            onPress={() => router.push({ pathname: '/payday', params: { id: payday.id } })}
          />
        ))}
        {untagged > 0 && (
          <Row title="Untagged" detail="Not from any payday yet" value={displayPesos(untagged)} />
        )}
      </GlassCard>
      <GlassCard>
        <Heading text="Expenses" />
        {expenses.slice(0, limit).map((e) => (
          <PartExpenseRow key={e.id} expense={e} />
        ))}
        {expenses.length > limit && (
          <TextButton label="Show more" onPress={() => setLimit(limit + pageSize)} />
        )}
      </GlassCard>
    </>
  );
}
