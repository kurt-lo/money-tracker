import { displayPesos } from '@/ledger/money';
import { shortDate } from '@/ledger/dates';
import type { HistoryEntry, IncomeSource } from '@/ledger/queries';

export const incomeTypes = [
  { value: 'salary', label: 'Salary' },
  { value: 'bonus', label: 'Bonus' },
  { value: 'extra', label: 'Extra' },
] as const;

/** For example "Salary, Nov 1" or "Starting balance, BPI". */
export function sourceLabel(source: Pick<IncomeSource, 'type' | 'date' | 'accountName'>): string {
  const type = incomeTypes.find((t) => t.value === source.type)?.label;
  return type ? `${type}, ${shortDate(source.date)}` : `Starting balance, ${source.accountName}`;
}

/** How an entry reads in a list. */
export function entryLabels(e: HistoryEntry): { title: string; detail: string; value: string } {
  const value = displayPesos(e.amount);
  if (e.kind === 'transfer') {
    return {
      title: e.note ?? `${e.accountName} to ${e.toAccountName}`,
      detail: e.note
        ? `${e.accountName} to ${e.toAccountName}, transfer, not spending`
        : 'Transfer, not spending',
      value,
    };
  }
  if (e.kind === 'starting_debt') return { title: 'Starting debt', detail: e.accountName, value };
  if (e.kind === 'income') {
    const type = incomeTypes.find((t) => t.value === e.incomeType)?.label;
    if (!type) return { title: 'Starting balance', detail: e.accountName, value: `+${value}` };
    return { title: e.note ?? type, detail: `${e.note ? `${type}, ` : ''}${e.accountName}`, value: `+${value}` };
  }
  const tagged = e.sources.reduce((sum, s) => sum + s.amount, 0);
  const from = e.sources.map(sourceLabel).join(' and ');
  const source = !from ? 'untagged' : `from ${from}${tagged < e.amount ? ', partly untagged' : ''}`;
  return {
    title: e.note ?? e.categoryName!,
    detail: [e.note && e.categoryName, e.accountName, source].filter(Boolean).join(', '),
    value,
  };
}
