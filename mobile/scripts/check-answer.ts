// Checks the AI model's replies to shared/cases/questions.json. Used on the PC and in model-test.
export type Reply = { ask: string; label?: string; month?: number; day?: number; words?: string };
export type Question = { text: string; expect: Reply; otherSide?: boolean };
type Entry = { id: string; kind: string; date: string; type?: string; category?: string; note?: string };

export const labelsOf = (cases: { incomeLabels: string[]; expenseLabels: string[] }) => ({
  income: ['Salary', 'Bonus', 'Extra', ...cases.incomeLabels],
  expense: ['Food', 'Fare', 'Bills', 'Other', ...cases.expenseLabels],
});

function nameOf(entry: Entry): string {
  const name = entry.category ?? entry.type ?? '';
  return name.charAt(0).toUpperCase() + name.slice(1);
}

/** Whether a word in the text starts like this, so "meralco" matches but "nong" does not match "Ninong". */
const startsWord = (text: string, start: string) =>
  text.toLowerCase().split(/\s+/).some((word) => word.startsWith(start));

/** The records that a reply leads to, as text to compare. */
export function findRecords(entries: Entry[], { ask, label, month, day, words = '' }: Reply): string {
  if (ask === 'unsupported') return ask;
  const list = (found: Entry[]) => `${found[0]?.kind ?? ask}: ${found.map((e) => e.id).join(', ') || 'nothing'}`;
  // Only words that are in some note can find anything, so "grab ride" searches for "grab".
  const asked = words.toLowerCase().split(/\s+/).filter(Boolean);
  const typed = asked.filter((word) => entries.some((e) => startsWord(e.note ?? '', word)));
  if (asked.length > 0 && typed.length === 0 && !(label || month || day)) return `${ask}: nothing`;
  const hasWords = (text: string) => typed.every((word) => startsWord(text, word));

  const matches = entries.filter((e) =>
    e.kind === ask &&
    (!label || nameOf(e) === label) &&
    (!month || Number(e.date.slice(5, 7)) === month) &&
    (!day || Number(e.date.slice(8)) === day));
  const narrowed = matches.filter((e) => hasWords(`${nameOf(e)} ${e.note ?? ''}`));
  if (narrowed.length > 0) return list(narrowed);

  // The model can guess a wrong label or side. Words that match a note count for more than either.
  if (typed.length > 0) {
    const noted = entries.filter((e) => hasWords(e.note ?? ''));
    const same = noted.filter((e) => e.kind === ask);
    if (noted.length > 0) return list(same.length > 0 ? same : noted);
  }
  // Words that match nothing are left out if the question also gave a label or date.
  return list(label || month || day ? matches : []);
}

/** The app asks which side is meant when both have the label, so either side is right. */
export function isRight(entries: Entry[], question: Question, reply: Reply): boolean {
  const { expect, otherSide } = question;
  const wanted = otherSide && reply.ask !== 'unsupported' && reply.label === expect.label
    ? { ask: reply.ask, label: reply.label }
    : expect;
  return findRecords(entries, reply) === findRecords(entries, wanted);
}
