import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { AccountStack } from '@/components/account-stack';
import { Heading, IconButton, PrimaryButton, TextButton } from '@/components/controls';
import { GlassCard } from '@/components/glass-card';
import { labelLooks } from '@/components/label-icon';
import { useLedger } from '@/components/ledger-provider';
import { Page, slantTextWidth } from '@/components/page';
import { PaydayStrip } from '@/components/payday-strip';
import { useToday } from '@/components/use-today';
import { periodRange } from '@/ledger/dates';
import { displayPesos } from '@/ledger/money';
import { listPaydays } from '@/ledger/paydays';
import { listAccounts, listCategories, moneySummary, spendingIn } from '@/ledger/queries';

const shownPaydays = 3;

function Spent({ label, amount }: { label: string; amount: number }) {
  return (
    <View
      accessible
      accessibilityLabel={`${label} ${displayPesos(amount)}`}
      className="flex-1 rounded-2xl border border-line bg-well px-4 py-3">
      <Text className="font-body text-sm text-muted">{label}</Text>
      <Text className="font-body-semibold text-xl text-ink" adjustsFontSizeToFit numberOfLines={1}>
        {displayPesos(amount)}
      </Text>
    </View>
  );
}

export default function Home() {
  const { db } = useLedger();
  useToday();
  const accounts = listAccounts(db).filter((a) => !a.archived);
  const { totalMoney, cardDebt } = moneySummary(db);
  const paydays = listPaydays(db).filter((p) => p.left > 0);
  const lookOf = labelLooks(listCategories(db));
  const spent = (period: 'today' | 'yesterday') =>
    spendingIn(db, { range: periodRange(period) }).reduce((sum, s) => sum + s.amount, 0);

  return (
    <Page tab slant="home">
      <View className="flex-row items-start justify-between">
        <View accessible accessibilityRole="header" style={{ width: slantTextWidth }}>
          <Text className="font-body text-base text-muted">Total money</Text>
          <Text className="font-body-bold text-[42px] leading-[52px] text-ink" adjustsFontSizeToFit numberOfLines={1}>
            {displayPesos(totalMoney)}
          </Text>
          {cardDebt !== 0 && (
            <Text className="font-body text-base text-muted">
              Card debt <Text className="font-body-semibold text-ink">{displayPesos(cardDebt)}</Text>
            </Text>
          )}
        </View>
        <IconButton icon="menu" label="Accounts, labels and backup" onPress={() => router.push('/manage')} />
      </View>
      {accounts.length > 0 ? (
        <>
          <AccountStack accounts={accounts} />
          <View className="flex-row gap-3">
            <Spent label="Spent today" amount={spent('today')} />
            <Spent label="Yesterday" amount={spent('yesterday')} />
          </View>
          {paydays.length > 0 && (
            <GlassCard>
              <Heading text="Paydays" />
              {paydays.slice(0, shownPaydays).map((p) => (
                <PaydayStrip key={p.id} payday={p} lookOf={lookOf} />
              ))}
              {paydays.length > shownPaydays && (
                <TextButton
                  label={`See all ${paydays.length} with money left`}
                  onPress={() => router.push('/paydays')}
                />
              )}
            </GlassCard>
          )}
        </>
      ) : (
        <>
          <GlassCard>
            <Heading text="Where is your money?" />
            <Text className="mt-1 font-body text-base text-muted">
              Add a bank, e-wallet, cash or credit card account and what is in it now.
            </Text>
          </GlassCard>
          <PrimaryButton label="Add an account" onPress={() => router.push('/account')} />
        </>
      )}
    </Page>
  );
}
