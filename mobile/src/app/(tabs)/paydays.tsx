import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import colors from '@/components/colors.json';
import { Row, Rows, Segments } from '@/components/controls';
import { GlassCard } from '@/components/glass-card';
import { Icon } from '@/components/icon';
import { listLabelIncomes } from '@/components/income-labels';
import { incomeLook, LabelIcon, labelLooks } from '@/components/label-icon';
import { useLedger } from '@/components/ledger-provider';
import { Page } from '@/components/page';
import { PaydayCard } from '@/components/payday-strip';
import { UntaggedRow } from '@/components/traces';
import { displayPesos } from '@/ledger/money';
import { listPaydays, type Payday, untaggedTotal } from '@/ledger/paydays';
import { listCategories } from '@/ledger/queries';

type Group = 'left' | 'used' | 'label';
const groups: { value: Group; label: string }[] = [
  { value: 'left', label: 'Money left' },
  { value: 'used', label: 'Used up' },
  { value: 'label', label: 'By label' },
];

const Message = ({ text }: { text: string }) => (
  <GlassCard>
    <Text className="font-body text-base text-ink">{text}</Text>
  </GlassCard>
);

function AskButton() {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push('/ask')}
      className="min-h-[56px] flex-row items-center gap-3 rounded-2xl border border-edge bg-well px-4 active:opacity-70">
      <Icon name="question" color={colors.text.accent} />
      <Text className="flex-1 font-body text-lg text-muted">Ask about your money</Text>
      <Icon name="next" color={colors.text.accent} size={20} />
    </Pressable>
  );
}

function LabelTotals() {
  const { db } = useLedger();
  return (
    <View>
      <Rows>
        {listLabelIncomes(db)
          .filter((l) => l.paydays.length > 0)
          .map((l) => (
            <Row
              key={l.id}
              arrow
              icon={<LabelIcon look={incomeLook(l.own, l.name)} />}
              title={l.name}
              detail={`${displayPesos(l.left)} left`}
              value={displayPesos(l.amount)}
              onPress={() => router.push({ pathname: '/income-label', params: { id: l.id } })}
            />
          ))}
      </Rows>
    </View>
  );
}

export default function Paydays() {
  const { db } = useLedger();
  const [group, setGroup] = useState<Group>('left');
  const paydays = listPaydays(db);
  const lookOf = labelLooks(listCategories(db));
  const untagged = untaggedTotal(db);
  const withMoney = paydays.filter((p) => p.left > 0);
  const usedUp = paydays.filter((p) => p.left === 0).reverse();

  const cards = (list: Payday[]) => list.map((p) => <PaydayCard key={p.id} payday={p} lookOf={lookOf} />);

  if (paydays.length === 0) {
    return (
      <Page tab title="Paydays">
        <Message text="Add an income to see what it pays for." />
        {untagged > 0 && <UntaggedRow amount={untagged} />}
      </Page>
    );
  }
  return (
    <Page tab title="Paydays">
      <AskButton />
      <Segments options={groups} selected={group} onSelect={setGroup} />
      {group === 'left' && (
        <>
          {withMoney.length > 0 ? (
            <View accessible className="flex-row flex-wrap items-baseline justify-between gap-x-4">
              <Text className="font-body-bold text-3xl text-ink">
                {displayPesos(withMoney.reduce((sum, p) => sum + p.left, 0))}
              </Text>
              <Text className="font-body text-base text-muted">
                {`left from ${withMoney.length} ${withMoney.length === 1 ? 'income' : 'incomes'}`}
              </Text>
            </View>
          ) : (
            <Message text="No income has money left." />
          )}
          {cards(withMoney)}
          {untagged > 0 && <UntaggedRow amount={untagged} />}
        </>
      )}
      {group === 'used' && (usedUp.length > 0 ? cards(usedUp) : <Message text="No income is used up yet." />)}
      {group === 'label' && <LabelTotals />}
    </Page>
  );
}
