import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { AccountRow } from '@/components/account-row';
import { PrimaryButton, SecondaryButton } from '@/components/controls';
import { GlassCard } from '@/components/glass-card';
import { useLedger } from '@/components/ledger-provider';
import { Page } from '@/components/page';
import { displayPesos } from '@/ledger/money';
import { listAccounts, moneySummary } from '@/ledger/queries';

export default function Home() {
  const { db } = useLedger();
  const accounts = listAccounts(db).filter((a) => !a.archived);
  const { totalMoney, cardDebt } = moneySummary(db);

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
          <GlassCard>
            {accounts.map((a) => (
              <AccountRow key={a.id} account={a} />
            ))}
          </GlassCard>
          <SecondaryButton label="Accounts and categories" onPress={() => router.push('/manage')} />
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
          <SecondaryButton label="Accounts and categories" onPress={() => router.push('/manage')} />
        </>
      )}
    </Page>
  );
}
