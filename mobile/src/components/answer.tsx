import { router } from 'expo-router';
import { Text } from 'react-native';

import { categoryColors } from '@/components/category-colors';
import { Row, SecondaryButton } from '@/components/controls';
import { sourceLabel } from '@/components/entry-labels';
import { GlassCard } from '@/components/glass-card';
import { listLabelIncomes } from '@/components/income-labels';
import { useLedger } from '@/components/ledger-provider';
import { PaydayStrip } from '@/components/payday-strip';
import { ExpenseLabelTrace, IncomeLabelTrace, IncomeTrace } from '@/components/traces';
import { shortDate } from '@/ledger/dates';
import { displayPesos } from '@/ledger/money';
import { listPaydays } from '@/ledger/paydays';
import { type HistoryEntry, listCategories } from '@/ledger/queries';
import type { Side, Understood } from '@/ledger/question-prompt';
import { type Answer as Found, describeQuestion, findAnswer } from '@/ledger/questions';

const examples = [
  'Saan napunta sweldo ko nung Nov 1?',
  'Saan galing pinambili ko ng food?',
  'What did I use to pay for Meralco?',
];

const Message = ({ text }: { text: string }) => (
  <GlassCard>
    <Text className="font-body text-base text-ink">{text}</Text>
  </GlassCard>
);

/** Questions that the app can answer. Pressing one puts it in the question box. */
export function Examples({ onPick }: { onPick: (question: string) => void }) {
  return (
    <GlassCard>
      <Text accessibilityRole="header" className="pb-1 font-body-semibold text-lg text-ink">
        You can ask
      </Text>
      {examples.map((question) => (
        <Row key={question} title={question} onPress={() => onPick(question)} />
      ))}
    </GlassCard>
  );
}

/** An expense that matches a question, and every income that paid for it. */
function PaidExpense({ expense: e }: { expense: HistoryEntry }) {
  const untagged = e.amount - e.sources.reduce((sum, s) => sum + s.amount, 0);
  return (
    <GlassCard>
      <Row
        title={e.note ?? e.categoryName!}
        detail={[e.note && e.categoryName, e.accountName, shortDate(e.date)].filter(Boolean).join(', ')}
        value={displayPesos(e.amount)}
        onPress={() => router.push({ pathname: '/entry', params: { id: e.parentId ?? e.id } })}
      />
      {e.sources.map((s, index) => (
        <Row key={index} title={`Paid from ${sourceLabel(s)}`} value={displayPesos(s.amount)} />
      ))}
      {e.sources.length === 0 ? (
        <Text className="font-body text-base text-ink">This is not tagged to any income.</Text>
      ) : (
        untagged > 0 && <Row title="Not tagged to any income" value={displayPesos(untagged)} />
      )}
    </GlassCard>
  );
}

function Records({ found, onSide }: { found: Found; onSide: (side: Side) => void }) {
  const { db } = useLedger();
  switch (found.kind) {
    case 'unsupported':
      return <Message text="I cannot answer that. I can only find where your money went or came from." />;
    case 'nothing':
      return <Message text="No record matches that. Try the label, the date or a word from the note." />;
    case 'chooseSide':
      return (
        <>
          <Message text={`You have two labels named ${found.label}. Which one do you mean?`} />
          <SecondaryButton label="Money that came in" onPress={() => onSide('income')} />
          <SecondaryButton label="Spending" onPress={() => onSide('expense')} />
        </>
      );
    case 'income': {
      const payday = listPaydays(db).find((p) => p.id === found.id)!;
      return (
        <>
          <Text accessibilityRole="header" className="font-body-semibold text-lg text-ink">
            {sourceLabel(payday)}
          </Text>
          <IncomeTrace payday={payday} />
        </>
      );
    }
    case 'incomeLabel':
      return <IncomeLabelTrace label={listLabelIncomes(db).find((l) => l.id === found.id)!} />;
    case 'expenseLabel':
      return <ExpenseLabelTrace key={found.id} id={found.id} />;
    case 'chooseIncome': {
      const colorOf = categoryColors(listCategories(db));
      const totals = listLabelIncomes(db).filter((l) => found.labels.some(({ id }) => id === l.id));
      return (
        <GlassCard>
          <Text accessibilityRole="header" className="pb-1 font-body-semibold text-lg text-ink">
            Which one do you mean?
          </Text>
          {found.incomes.map((p) => (
            <PaydayStrip key={p.id} payday={p} colorOf={colorOf} />
          ))}
          {totals.map((l) => (
            <Row
              key={l.id}
              title={`All ${l.name}`}
              detail={`${displayPesos(l.left)} left`}
              value={displayPesos(l.amount)}
              onPress={() => router.push({ pathname: '/income-label', params: { id: l.id } })}
            />
          ))}
        </GlassCard>
      );
    }
    case 'expenses':
      return found.expenses.map((e) => <PaidExpense key={e.id} expense={e} />);
  }
}

type AnswerProps = { understood: Understood; side?: Side; onSide: (side: Side) => void };

/** What was understood and the matching records, read again after every change to them. */
export function Answer({ understood, side, onSide }: AnswerProps) {
  const { db } = useLedger();
  const found = findAnswer(db, understood, side);
  return (
    <>
      {found.understood.ask !== 'unsupported' && (
        <Text accessibilityLiveRegion="polite" className="font-body text-base text-muted">
          I understood: {describeQuestion(found.understood)}
        </Text>
      )}
      {found.missing && found.answer.kind !== 'nothing' && (
        <Text className="font-body-medium text-base text-ink">
          No record has “{found.missing}” in its note, so this shows more than you asked for.
        </Text>
      )}
      <Records found={found.answer} onSide={onSide} />
    </>
  );
}
