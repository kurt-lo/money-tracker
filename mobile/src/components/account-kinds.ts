import type { AccountKind } from '@/ledger/accounts';
import { displayPesos } from '@/ledger/money';
import type { Account } from '@/ledger/queries';

export const accountKinds: { value: AccountKind; label: string }[] = [
  { value: 'bank', label: 'Bank' },
  { value: 'ewallet', label: 'E-wallet' },
  { value: 'cash', label: 'Cash' },
  { value: 'credit_card', label: 'Credit card' },
];

export const accountKindLabel = (kind: AccountKind) =>
  accountKinds.find((k) => k.value === kind)!.label;

/** The balance as shown. A credit card shows what is owed. */
export const accountBalance = ({ kind, balance }: Account) =>
  kind === 'credit_card' && balance < 0 ? `${displayPesos(-balance)} owed` : displayPesos(balance);
