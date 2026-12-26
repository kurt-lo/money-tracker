import { router } from 'expo-router';
import { Pressable, Text } from 'react-native';

import { categoryColors } from '@/components/category-colors';
import { Row } from '@/components/controls';
import { GlassCard } from '@/components/glass-card';
import { useLedger } from '@/components/ledger-provider';
import { Page } from '@/components/page';
import { PaydayStrip } from '@/components/payday-strip';
import { listLabelIncomes } from '@/components/income-labels';
import { displayPesos } from '@/ledger/money';
import { listPaydays, type Payday, untaggedTotal } from '@/ledger/paydays';
import { listCategories } from '@/ledger/queries';

export default function Paydays() {
  const { db } = useLedger();
  const paydays = listPaydays(db);
  const colorOf = categoryColors(listCategories(db));
  const untagged = untaggedTotal(db);

  const group = (title: string, list: Payday[]) =>
    list.length > 0 && (
      <GlassCard>
        <Text accessibilityRole="header" className="pb-1 font-body-semibold text-lg text-ink">
          {title}
        </Text>
        {list.map((p) => (
          <PaydayStrip key={p.id} payday={p} colorOf={colorOf} />
        ))}
      </GlassCard>
    );

  return (
    <Page tab title="Paydays">
      {paydays.length > 0 && (
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/ask')}
          className="min-h-[52px] justify-center rounded-2xl border border-glass-edge bg-glass px-4 active:opacity-70">
          <Text className="font-body text-lg text-muted">Ask about your money</Text>
        </Pressable>
      )}
      {paydays.length === 0 && (
        <GlassCard>
          <Text className="font-body text-base text-ink">Add an income to see what it pays for.</Text>
        </GlassCard>
      )}
      {group('Money left', paydays.filter((p) => p.left > 0))}
      {untagged > 0 && (
        <GlassCard className="py-3">
          <Row
            title="Untagged spending"
            detail="Not from any payday yet"
            value={displayPesos(untagged)}
            onPress={() => router.push('/untagged')}
          />
        </GlassCard>
      )}
      {group('Used up', paydays.filter((p) => p.left === 0).reverse())}
      {paydays.length > 0 && (
        <GlassCard>
          <Text accessibilityRole="header" className="pb-1 font-body-semibold text-lg text-ink">
            By label
          </Text>
          {listLabelIncomes(db)
            .filter((l) => l.paydays.length > 0)
            .map((l) => (
              <Row
                key={l.id}
                title={l.name}
                detail={`${displayPesos(l.left)} left`}
                value={displayPesos(l.amount)}
                onPress={() => router.push({ pathname: '/income-label', params: { id: l.id } })}
              />
            ))}
        </GlassCard>
      )}
    </Page>
  );
}
