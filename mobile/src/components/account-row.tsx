import { router } from 'expo-router';

import { accountKindLabel } from '@/components/account-kinds';
import { Row } from '@/components/controls';
import { displayPesos } from '@/ledger/money';
import type { Account } from '@/ledger/queries';

/** An account and its balance. A credit card shows what is owed. */
export function AccountRow({ account }: { account: Account }) {
  const owed = account.kind === 'credit_card' && account.balance < 0;
  return (
    <Row
      title={account.name}
      detail={accountKindLabel(account.kind)}
      value={owed ? `${displayPesos(-account.balance)} owed` : displayPesos(account.balance)}
      onPress={() => router.push({ pathname: '/account', params: { id: account.id } })}
    />
  );
}
