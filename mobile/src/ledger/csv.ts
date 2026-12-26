import type { Database } from './database';
import { today } from './dates';
import { typedPesos } from './money';
import { incomeLabel } from './names';
import { type HistoryEntry, listHistory } from './queries';

const types = { income: 'Income', expense: 'Expense', transfer: 'Transfer', starting_debt: 'Starting debt' };
const columns = ['Date', 'Type', 'Amount', 'Label', 'Account', 'To account', 'Came from', 'Untagged', 'Note'];

/** One cell. A spreadsheet runs text that starts like a formula, so that gets an apostrophe in front. */
function cell(text: string): string {
  const safe = /^\s*[=+\-@\t\r\n＝＋－＠]/.test(text) ? `'${text}` : text;
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

function row(e: HistoryEntry): string[] {
  const tagged = e.sources.reduce((sum, s) => sum + s.amount, 0);
  const from = e.sources.map((s) => `${incomeLabel(s)} ${s.date} ${s.accountName}: ${typedPesos(s.amount)}`);
  return [
    e.date,
    types[e.kind],
    typedPesos(e.amount),
    e.categoryName ?? (e.incomeType ? incomeLabel({ type: e.incomeType, labelName: e.labelName }) : ''),
    e.accountName,
    e.toAccountName ?? '',
    from.join('; '),
    e.kind === 'expense' && tagged < e.amount ? typedPesos(e.amount - tagged) : '',
    e.note ?? '',
  ];
}

/** Every entry, newest first. The mark at the start tells Excel that the text is UTF-8. */
export function createCsv(db: Database): string {
  const entries = listHistory(db, Infinity, {}).days.flatMap((day) => day.entries);
  return `\uFEFF${[columns, ...entries.map(row)].map((cells) => `${cells.map(cell).join(',')}\r\n`).join('')}`;
}

export const csvName = (now?: Date) => `money-tracker-entries-${today(now)}`;
