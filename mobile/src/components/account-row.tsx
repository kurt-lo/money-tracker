import { router } from 'expo-router';

import { accountBalance, accountKindLabel } from '@/components/account-kinds';
import { IconTile, Row } from '@/components/controls';
import type { Account } from '@/ledger/queries';

/** An account and its balance. */
export function AccountRow({ account }: { account: Account }) {
  return (
    <Row
      arrow
      icon={<IconTile name={account.kind} />}
      title={account.name}
      detail={accountKindLabel(account.kind)}
      value={accountBalance(account)}
      onPress={() => router.push({ pathname: '/account', params: { id: account.id } })}
    />
  );
}
