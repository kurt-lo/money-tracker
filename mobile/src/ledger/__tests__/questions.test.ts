import finalQuestions from '../../../../shared/cases/question-final.json';
import practice from '../../../../shared/cases/question-practice.json';
import cases from '../../../../shared/cases/questions.json';
import { createEntry } from '../entries';
import { incomeLabel } from '../names';
import { listPaydays } from '../paydays';
import { listCategories, listHistory } from '../queries';
import { type ModelReply, parseReply, type Understood, understand } from '../question-prompt';
import { type Answer, findAnswer, questionLabels } from '../questions';
import { type NamedEntry, openNamedLedger } from '../testing/named-ledger';
import modelReplies from './fixtures/model-replies.json';

const l = openNamedLedger();
for (const a of cases.accounts) l.account(a.id, a.kind as 'bank' | 'ewallet');
cases.incomeLabels.forEach(l.incomeLabel);
cases.expenseLabels.forEach(l.category);
for (const e of cases.entries) l.create(e as NamedEntry);

const entries = listHistory(l.db, Infinity, {}).days.flatMap((d) => d.entries);
const incomes = listPaydays(l.db);

type Question = { text: string; expect: { ask: string; label?: string; month?: number; day?: number; words?: string } };
const questions: Question[] = [...cases.questions, ...practice, ...finalQuestions];

test('no question is asked twice, so the final 30 stay new', () => {
  expect(finalQuestions).toHaveLength(30);
  expect(new Set(questions.map((q) => q.text)).size).toBe(questions.length);
});

test.each(questions.filter((q) => q.expect.ask !== 'unsupported'))(
  'the records can answer "$text"',
  ({ expect: { ask, label, month, day, words } }) => {
    const found = ask === 'income'
      ? incomes.filter((p) => !label || incomeLabel(p) === label)
      : entries.filter((e) => e.kind === 'expense' && (!label || e.categoryName === label));
    const matching = found.filter((x) =>
      (!month || Number(x.date.slice(5, 7)) === month) &&
      (!day || Number(x.date.slice(8)) === day) &&
      (!words || x.note?.toLowerCase().includes(words)));
    expect(matching.length).toBeGreaterThan(0);
    if (ask === 'expense' && label) expect(listCategories(l.db).map((c) => c.name)).toContain(label);
  },
);

type Asked = Exclude<Understood, { ask: 'unsupported' }>;
const ask = (side: 'income' | 'expense', change: Partial<Asked> = {}): Asked =>
  ({ ask: side, label: '', month: 0, day: 0, words: '', whole: false, ...change });
const answer = (asked: Understood, side?: 'income' | 'expense') => findAnswer(l.db, asked, side).answer;
const labelId = (name: string) => l.id(`label:${name}`);

/** The names of the records in an answer. */
function recordsIn(found: Answer): string[] {
  const nameOf = (id: string) => cases.entries.find((e) => l.id(e.id) === id)!.id;
  if (found.kind === 'income') return [nameOf(found.id)];
  if (found.kind === 'chooseIncome') return found.incomes.map((p) => nameOf(p.id));
  if (found.kind === 'expenses') return found.expenses.map((e) => nameOf(e.id)).sort();
  return [];
}

describe('finding the records for a question', () => {
  test('one income opens its trace', () => {
    expect(answer(ask('income', { label: 'Salary', month: 11, day: 1 }))).toEqual({ kind: 'income', id: l.id('nov1') });
    expect(answer(ask('income', { label: 'Extra' }))).toEqual({ kind: 'income', id: l.id('sold') });
  });

  test('several incomes are listed with the total of their label', () => {
    const bonus = answer(ask('income', { label: 'Bonus' }));
    expect(recordsIn(bonus)).toEqual(['thirteenth', 'party']);
    expect(bonus).toMatchObject({ labels: [{ id: 'bonus', name: 'Bonus' }] });
    // The label's total covers every date, so it is not offered for one month.
    const november = answer(ask('income', { label: 'Salary', month: 11 }));
    expect(recordsIn(november)).toEqual(['nov1', 'nov15']);
    expect(november).toMatchObject({ labels: [] });
  });

  test('all of a label opens its totals', () => {
    expect(answer(ask('income', { label: 'Freelance', whole: true })))
      .toEqual({ kind: 'incomeLabel', id: labelId('Freelance') });
    expect(answer(ask('expense', { label: 'Food' }))).toEqual({ kind: 'expenseLabel', id: l.categories.Food });
  });

  test('a label on both sides asks which one, then answers for the chosen side', () => {
    const gift = ask('income', { label: 'Gift' });
    expect(answer(gift)).toEqual({ kind: 'chooseSide', label: 'Gift' });
    expect(answer(gift, 'expense')).toEqual({ kind: 'expenseLabel', id: l.categories.Gift });
    // Both are from the same day, so their order is not fixed.
    expect(recordsIn(answer(gift, 'income')).sort()).toEqual(['ninong', 'tita']);
  });

  test('an expense is found by its note, with what paid for it', () => {
    const meralco = answer(ask('expense', { words: 'meralco' }));
    const sources = [{ type: 'salary', date: '2026-11-01' }];
    expect(meralco).toMatchObject({ expenses: [{ note: 'Meralco', sources }] });
    const sapatos = answer(ask('expense', { words: 'sapatos' }));
    expect(sapatos).toMatchObject({ expenses: [{ note: 'Sapatos', sources: [] }] });
  });

  test('words in a note win over a wrong label or side, and what was understood says so', () => {
    const found = findAnswer(l.db, ask('expense', { label: 'Bills', words: 'ninong' }));
    expect(recordsIn(found.answer)).toEqual(['ninong']);
    expect(found.understood).toMatchObject({ ask: 'income', label: '', words: 'ninong' });
    expect(findAnswer(l.db, ask('expense', { words: 'grab ride' })).understood).toMatchObject({ words: 'grab' });
  });

  test('words that are in no note are reported, because the label alone covers more', () => {
    const found = findAnswer(l.db, ask('expense', { label: 'Food', words: 'shampoo' }));
    expect(found).toMatchObject({ answer: { kind: 'expenseLabel' }, missing: 'shampoo' });
    expect(findAnswer(l.db, ask('expense', { words: 'meralco' })).missing).toBeUndefined();
    expect(findAnswer(l.db, ask('expense', { label: 'Food' })).missing).toBeUndefined();
  });

  test('nothing is shown when nothing matches', () => {
    expect(answer(ask('expense', { words: 'shampoo' }))).toEqual({ kind: 'nothing' });
    expect(answer(ask('income', { label: 'Salary', month: 5 }))).toEqual({ kind: 'nothing' });
    expect(answer(ask('income'))).toEqual({ kind: 'nothing' });
    expect(answer({ ask: 'unsupported' })).toEqual({ kind: 'unsupported' });
  });

  test('a label nothing uses opens its empty screen', () => {
    const empty = openNamedLedger();
    empty.incomeLabel('Raket');
    expect(findAnswer(empty.db, ask('income', { label: 'Raket' })).answer)
      .toEqual({ kind: 'incomeLabel', id: empty.id('label:Raket') });
  });

  test('entries of an archived label and a new one with the same name are both found', () => {
    const two = openNamedLedger();
    two.account('BPI', 'bank');
    const income = { kind: 'income' as const, type: 'Raket', amount: 100, date: '2026-12-01', account: 'BPI' };
    two.incomeLabel('Raket');
    two.create({ ...income, id: 'old' });
    two.archiveIncomeLabel('Raket');
    two.db.run("insert into income_labels (id, name, name_key) values ('new', 'Raket', 'raket')");
    createEntry(two.db, {
      id: 'e', kind: 'income', amount: 200, date: '2026-12-02', accountId: two.id('BPI'),
      incomeType: 'extra', labelId: 'new',
    });
    expect(questionLabels(two.db).income).toEqual(['Salary', 'Bonus', 'Extra', 'Raket']);
    const found = findAnswer(two.db, ask('income', { label: 'Raket', whole: true })).answer;
    expect(found).toMatchObject({ kind: 'chooseIncome', incomes: [{ amount: 100 }, { amount: 200 }] });
    expect(found.kind === 'chooseIncome' && found.labels).toHaveLength(2);
  });
});

test('replies that are cut off or not allowed are refused', () => {
  const labels = questionLabels(l.db);
  for (const text of ['', '{"ask":"inc', 'null', '[]', '{}', '{"ask":"delete"}', '{"ask":"income"}',
    '{"ask":"income","label":"Food","words":""}', '{"ask":"expense","label":"Food","words":5}']) {
    expect(parseReply(text, labels)).toBeNull();
  }
  expect(parseReply('{"ask":"expense","label":"Food","words":""}', labels)).toMatchObject({ label: 'Food' });
  expect(parseReply('{"ask":"unsupported"}', labels)).toEqual({ ask: 'unsupported' });
});

test("the model's real replies lead to the right records, and change none", () => {
  const before = [l.balances(), l.left(), l.totals()];
  const labels = questionLabels(l.db);
  const wrong = finalQuestions.filter(({ text, expect: wanted }) => {
    const reply = modelReplies.find((r) => r.text === text)!.reply as ModelReply;
    expect(parseReply(JSON.stringify(reply), labels)).toEqual(reply);
    const got = findAnswer(l.db, understand(text, reply, labels)).answer;
    const right = findAnswer(l.db, { ...ask('income'), whole: / all /.test(text), ...wanted } as Understood).answer;
    return JSON.stringify(got) !== JSON.stringify(right);
  });
  expect(wrong.map((q) => q.text)).toEqual(['show me my gift']);
  expect([l.balances(), l.left(), l.totals()]).toEqual(before);
});
