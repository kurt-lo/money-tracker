import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { AccountStack } from '@/components/account-stack';
import { categoryColors } from '@/components/category-colors';
import { PrimaryButton, SecondaryButton, TextButton } from '@/components/controls';
import { GlassCard } from '@/components/glass-card';
import { useLedger } from '@/components/ledger-provider';
import { Page } from '@/components/page';
import { PaydayStrip } from '@/components/payday-strip';
import { useToday } from '@/components/use-today';
import { periodRange } from '@/ledger/dates';
import { displayPesos } from '@/ledger/money';
import { listPaydays } from '@/ledger/paydays';
import { listAccounts, listCategories, moneySummary, spendingIn } from '@/ledger/queries';

const shownPaydays = 3;

export default function Home() {
  const { db } = useLedger();
  useToday();
  const accounts = listAccounts(db).filter((a) => !a.archived);
  const { totalMoney, cardDebt } = moneySummary(db);
  const paydays = listPaydays(db).filter((p) => p.left > 0);
  const colorOf = categoryColors(listCategories(db));
  const spent = (period: 'today' | 'yesterday') =>
    displayPesos(spendingIn(db, { range: periodRange(period) }).reduce((sum, s) => sum + s.amount, 0));

  return (
    <Page tab>
      <View accessible accessibilityRole="header" className="items-center py-2">
        <Text className="font-body text-base text-muted">Total money</Text>
        <Text className="font-body-bold text-5xl text-ink" adjustsFontSizeToFit numberOfLines={1}>
          {displayPesos(totalMoney)}
        </Text>
        {cardDebt !== 0 && (
          <Text className="mt-1 font-body text-base text-muted">
            Card debt <Text className="font-body-semibold text-ink">{displayPesos(cardDebt)}</Text>
          </Text>
        )}
      </View>
      {accounts.length > 0 ? (
        <>
          <AccountStack accounts={accounts} />
          <View className="flex-row flex-wrap justify-between gap-x-4 px-2">
            <Text className="font-body text-base text-muted">
              Spent today <Text className="font-body-semibold text-ink">{spent('today')}</Text>
            </Text>
            <Text className="font-body text-base text-muted">
              Yesterday <Text className="font-body-semibold text-ink">{spent('yesterday')}</Text>
            </Text>
          </View>
          {paydays.length > 0 && (
            <GlassCard>
              <Text accessibilityRole="header" className="pb-1 font-body-semibold text-lg text-ink">
                Paydays
              </Text>
              {paydays.slice(0, shownPaydays).map((p) => (
                <PaydayStrip key={p.id} payday={p} colorOf={colorOf} />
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
            <Text className="font-body-semibold text-lg text-ink">Where is your money?</Text>
            <Text className="mt-1 font-body text-base text-muted">
              Add a bank, e-wallet, cash or credit card account and what is in it now.
            </Text>
          </GlassCard>
          <PrimaryButton label="Add an account" onPress={() => router.push('/account')} />
        </>
      )}
      <SecondaryButton label="Accounts and categories" onPress={() => router.push('/manage')} />
      <SecondaryButton label="Backup and restore" onPress={() => router.push('/backup')} />
    </Page>
  );
}
