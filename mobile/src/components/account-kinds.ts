import type { AccountKind } from '@/ledger/accounts';

export const accountKinds: { value: AccountKind; label: string }[] = [
  { value: 'bank', label: 'Bank' },
  { value: 'ewallet', label: 'E-wallet' },
  { value: 'cash', label: 'Cash' },
  { value: 'credit_card', label: 'Credit card' },
];

export const accountKindLabel = (kind: AccountKind) =>
  accountKinds.find((k) => k.value === kind)!.label;
