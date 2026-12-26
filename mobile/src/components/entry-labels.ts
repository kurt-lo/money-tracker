import { displayPesos } from '@/ledger/money';
import { shortDate } from '@/ledger/dates';
import { builtInIncomeLabels, incomeLabel } from '@/ledger/names';
import type { HistoryEntry, IncomeSource } from '@/ledger/queries';

export const incomeTypes = (['salary', 'bonus', 'extra'] as const).map((value) => ({
  value, label: builtInIncomeLabels[value],
}));

type NamedIncome = Pick<IncomeSource, 'type' | 'labelName' | 'date' | 'note' | 'accountName'>;

/** For example "Salary, Nov 1" or "Starting balance, BPI". */
export const incomeTitle = (income: Omit<NamedIncome, 'note'>): string =>
  `${incomeLabel(income)}, ${income.type === 'starting_balance' ? income.accountName : shortDate(income.date)}`;

/** The title with the note, which tells similar incomes apart: "Gift, Dec 25 (Tita)". */
export function sourceLabel(income: NamedIncome): string {
  const note = income.note?.replace(/\s+/g, ' ');
  if (!note) return incomeTitle(income);
  return `${incomeTitle(income)} (${note.length > 30 ? `${note.slice(0, 29).trim()}…` : note})`;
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
    if (e.incomeType === 'starting_balance') return { title: 'Starting balance', detail: e.accountName, value: `+${value}` };
    const type = incomeLabel({ type: e.incomeType!, labelName: e.labelName });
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
