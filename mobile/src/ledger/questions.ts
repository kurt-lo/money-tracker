import type { Database } from './database';
import { monthName } from './dates';
import { builtInIncomeLabels, comparable, incomeLabel } from './names';
import { listPaydays, type Payday } from './paydays';
import { type HistoryEntry, listCategories, listHistory, listIncomeLabels } from './queries';
import type { QuestionLabels, Side, Understood } from './question-prompt';

const builtInTypes = ['salary', 'bonus', 'extra'] as const;
type LabelChoice = { id: string; name: string };
type Asked = Exclude<Understood, { ask: 'unsupported' }>;

/** Which records answer a question. The screens for each kind already calculate the amounts. */
export type Answer =
  | { kind: 'unsupported' | 'nothing' }
  /** Income and expenses both have this label, so the owner has to say which one. */
  | { kind: 'chooseSide'; label: string }
  | { kind: 'income'; id: string }
  | { kind: 'incomeLabel' | 'expenseLabel'; id: string }
  /** Several incomes match. The labels are for their totals. */
  | { kind: 'chooseIncome'; incomes: Payday[]; labels: LabelChoice[] }
  /** Each expense has the incomes that paid for it, or none if it is untagged. */
  | { kind: 'expenses'; expenses: HistoryEntry[] };

/** An answer with the question as it was finally understood, to show to the owner. */
export type Found = {
  understood: Understood;
  answer: Answer;
  /** Words from the question that are in no note, so the answer is about more than was asked. */
  missing?: string;
};

const incomeLabels = (db: Database): LabelChoice[] => [
  ...builtInTypes.map((id) => ({ id, name: builtInIncomeLabels[id] })),
  ...listIncomeLabels(db),
];

/** The label names to give to the model. Archived ones stay, because past entries still have them. */
export function questionLabels(db: Database): QuestionLabels {
  const unique = (labels: LabelChoice[]) => [...new Set(labels.map((l) => l.name))];
  return { income: unique(incomeLabels(db)), expense: unique(listCategories(db)) };
}

/** Whether a word in the note starts like this, so "nong" does not find "Ninong". */
const hasWordLike = (e: HistoryEntry, start: string) =>
  comparable(e.note ?? '').split(/[^\p{L}\p{N}]+/u).some((word) => word.startsWith(comparable(start)));

const sameName = (a: string, b: string) => comparable(a) === comparable(b);

const labelOf = (e: HistoryEntry) =>
  e.incomeType ? incomeLabel({ type: e.incomeType, labelName: e.labelName }) : (e.categoryName ?? '');

const matchesLabelAndDate = (e: HistoryEntry, { ask, label, month, day }: Asked) =>
  e.kind === ask &&
  (!label || sameName(labelOf(e), label)) &&
  (!month || Number(e.date.slice(5, 7)) === month) &&
  (!day || Number(e.date.slice(8)) === day);

/**
 * Finds the entries that a question is about. The model can guess a wrong label or side, so words
 * that are in a note count for more than either.
 */
function findEntries(db: Database, asked: Asked): { asked: Asked; entries: HistoryEntry[]; missing?: string } {
  const all = listHistory(db, Infinity).days.flatMap((day) => day.entries)
    .filter((e) => e.kind === 'income' || e.kind === 'expense');
  // Words that are in no note are left out, so "grab ride" looks for "grab".
  const words = asked.words.split(/\s+/).filter((word) => word && all.some((e) => hasWordLike(e, word)));
  const noted = all.filter((e) => words.every((word) => hasWordLike(e, word)));
  if (words.length > 0 && noted.length > 0) {
    const found = { ...asked, words: words.join(' ') };
    const exact = noted.filter((e) => matchesLabelAndDate(e, asked));
    if (exact.length > 0) return { asked: found, entries: exact };
    const side = noted.some((e) => e.kind === asked.ask) ? asked.ask : asked.ask === 'income' ? 'expense' : 'income';
    return {
      asked: { ...found, ask: side, label: '', month: 0, day: 0 },
      entries: noted.filter((e) => e.kind === side),
    };
  }
  const { label, month, day } = asked;
  return {
    asked: { ...asked, words: '' },
    missing: asked.words || undefined,
    entries: label || month || day ? all.filter((e) => matchesLabelAndDate(e, asked)) : [],
  };
}

/** Says how a question was understood, for example "Money that came in: Salary, Nov 1". */
export function describeQuestion(understood: Understood): string {
  if (understood.ask === 'unsupported') return 'Something this app cannot answer';
  const { ask, label, month, day, words } = understood;
  const date = [month ? monthName(month) : '', day || ''].filter(Boolean).join(' ');
  const about = [label, date, words && `"${words}" in the note`].filter(Boolean).join(', ');
  return `${ask === 'income' ? 'Money that came in' : 'Spending'}${about && `: ${about}`}`;
}

/** Finds the records that answer a question. `side` is the owner's choice after `chooseSide`. */
export function findAnswer(db: Database, understood: Understood, side?: Side): Found {
  if (understood.ask === 'unsupported') return { understood, answer: { kind: 'unsupported' } };
  const { asked, entries, missing } = findEntries(db, side ? { ...understood, ask: side } : understood);
  const { ask, label, month, day, words, whole } = asked;
  const found = (answer: Answer): Found => ({ understood: asked, answer, missing });

  const named = {
    income: incomeLabels(db).filter((l) => sameName(l.name, label)),
    expense: listCategories(db).filter((c) => sameName(c.name, label)),
  };
  if (!side && !words && named.income.length > 0 && named.expense.length > 0) {
    return found({ kind: 'chooseSide', label });
  }
  // An archived label can share its name with a newer one. Then the entries of both are listed.
  const only = !words && !month && !day && named[ask].length === 1 ? named[ask][0] : undefined;
  if (only && ask === 'expense') return found({ kind: 'expenseLabel', id: only.id });
  if (only && (whole || entries.length === 0)) return found({ kind: 'incomeLabel', id: only.id });

  if (entries.length === 0) return found({ kind: 'nothing' });
  if (ask === 'expense') return found({ kind: 'expenses', expenses: entries });
  if (entries.length === 1) return found({ kind: 'income', id: entries[0].id });
  const ids = new Set(entries.map((e) => e.id));
  return found({
    kind: 'chooseIncome',
    incomes: listPaydays(db).filter((p) => ids.has(p.id)),
    labels: words || month || day ? [] : named.income,
  });
}
