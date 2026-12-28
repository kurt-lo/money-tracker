import { router } from 'expo-router';

import { Row } from '@/components/controls';
import { LabelIcon, type LabelLook } from '@/components/label-icon';
import { shortDate } from '@/ledger/dates';
import { displayPesos } from '@/ledger/money';
import type { PartExpense } from '@/ledger/paydays';

type Props = { expense: PartExpense; lookOf: (id: string) => LabelLook };

/** An expense in a trace. Says so when only part of it counts here. */
export function PartExpenseRow({ expense: e, lookOf }: Props) {
  const details = [e.note && e.categoryName, e.accountName, shortDate(e.date)];
  if (e.part < e.amount) details.push(`part of a ${displayPesos(e.amount)} expense`);
  return (
    <Row
      icon={<LabelIcon look={lookOf(e.categoryId)} />}
      title={e.note ?? e.categoryName}
      detail={details.filter(Boolean).join(', ')}
      value={displayPesos(e.part)}
      onPress={() => router.push({ pathname: '/entry', params: { id: e.parentId ?? e.id } })}
    />
  );
}
