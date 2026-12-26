import { archiveLabel, createLabel, renameLabel } from '../labels';
import { addPaydays, listPaydays, traceExpenseLabel } from '../paydays';
import { getEntry, listCategories, listHistory, listIncomeLabels, listSources } from '../queries';
import { type NamedEntry, openNamedLedger } from '../testing/named-ledger';

function open() {
  const l = openNamedLedger();
  l.account('BPI', 'bank');
  l.account('GCash', 'ewallet');
  return l;
}
const income = (id: string, type: string, amount: number, more: Partial<NamedEntry> = {}): NamedEntry =>
  ({ id, kind: 'income', type, amount, date: '2026-12-10', account: 'BPI', ...more });
const expense = (id: string, category: string, amount: number, tags: [string, number][]): NamedEntry => ({
  id, kind: 'expense', category, amount, date: '2026-12-20', account: 'BPI',
  tags: tags.map(([from, part]) => ({ income: from, amount: part })),
});
const names = (l: ReturnType<typeof open>) => listIncomeLabels(l.db).map((x) => x.name);

test('refuses names that are taken by an active or built-in label', () => {
  const l = open();
  l.incomeLabel('Niño');
  for (const name of ['salary', ' BONUS ', 'Extra', 'starting balance', 'NIÑO']) {
    expect(() => createLabel(l.db, 'income', name, name)).toThrow('already have a label');
  }
  expect(() => createLabel(l.db, 'income', 'x', ' ')).toThrow('Enter a name');
  l.incomeLabel('Raket');
  expect(() => renameLabel(l.db, 'income', l.id('label:Raket'), 'Salary')).toThrow('already have a label');
  l.archiveIncomeLabel('Niño');
  createLabel(l.db, 'income', 'again', 'Niño');
  expect(names(l)).toEqual(['Niño', 'Raket', 'Niño']);
});

test('income and expense labels are separate', () => {
  const l = open();
  l.incomeLabel('Gift');
  l.category('Gift');
  createLabel(l.db, 'income', 'food', 'Food');
  expect(names(l)).toEqual(['Gift', 'Food']);
  expect(listCategories(l.db).filter((c) => c.name === 'Gift')).toHaveLength(1);
  expect(() => archiveLabel(l.db, 'expense', l.id('label:Gift'))).toThrow('you added');
});

test('renaming reaches every income, and archiving only stops new use', () => {
  const l = open();
  l.incomeLabel('Raket');
  l.create(income('a', 'Raket', 1000));
  renameLabel(l.db, 'income', l.id('label:Raket'), 'Freelance');
  expect(listSources(l.db)[0].labelName).toBe('Freelance');
  l.archiveIncomeLabel('Raket');
  expect(() => l.create(income('b', 'Raket', 1000))).toThrow('label is archived');
  l.update(income('a', 'Raket', 2000));
  expect(listPaydays(l.db)[0]).toMatchObject({ labelName: 'Freelance', amount: 2000 });
});

test('changing only the label keeps the amount, account and tags', () => {
  const l = open();
  l.incomeLabel('Gift');
  l.create(income('a', 'extra', 100000, { note: 'Tita' }));
  l.create(expense('e', 'Food', 46000, [['a', 46000]]));
  const before = [l.balances(), l.left(), l.totals()];
  for (const type of ['Gift', 'salary', 'Gift', 'extra']) {
    l.update(income('a', type, 100000, { note: 'Tita' }));
    expect([l.balances(), l.left(), l.totals()]).toEqual(before);
    const saved = getEntry(l.db, l.id('a'));
    expect(saved).toMatchObject({ note: 'Tita', labelId: type === 'Gift' ? l.id('label:Gift') : null });
  }
});

test('search finds an income by its own label and not by what it replaced', () => {
  const l = open();
  l.incomeLabel('Freelance');
  l.create(income('a', 'Freelance', 1000));
  l.create(income('b', 'extra', 1000));
  const find = (search: string) => listHistory(l.db, 50, { search }).days.flatMap((d) => d.entries.map((e) => e.id));
  expect(find('FREELANCE')).toEqual([l.id('a')]);
  expect(find('extra')).toEqual([l.id('b')]);
});

test('label totals agree from the income side and the expense side', () => {
  const l = open();
  l.incomeLabel('Freelance');
  l.create(income('pay', 'salary', 1500000, { date: '2026-11-01' }));
  l.create(income('f1', 'Freelance', 100000));
  l.create(income('f2', 'Freelance', 200000));
  l.create(expense('split', 'Food', 80000, [['f1', 46000], ['pay', 30000]]));
  l.create(expense('bill', 'Bills', 50000, [['f2', 50000]]));
  l.create(expense('loose', 'Food', 1000, []));

  const paydays = listPaydays(l.db);
  const freelance = addPaydays(paydays.filter((p) => p.labelId));
  expect(freelance).toMatchObject({ amount: 300000, spent: 96000, left: 204000 });
  expect(freelance.categories.map((c) => [c.name, c.amount])).toEqual([['Bills', 50000], ['Food', 46000]]);

  const food = traceExpenseLabel(l.db, l.categories.Food);
  expect(food).toMatchObject({ spent: 81000, untagged: 5000 });
  expect(food.incomes.map((i) => [i.payday.id, i.amount])).toEqual([[l.id('f1'), 46000], [l.id('pay'), 30000]]);

  const all = addPaydays(paydays);
  for (const c of listCategories(l.db)) {
    const { spent, untagged, incomes } = traceExpenseLabel(l.db, c.id);
    const tagged = incomes.reduce((sum, i) => sum + i.amount, 0);
    expect(tagged).toBe(all.categories.find((t) => t.categoryId === c.id)?.amount ?? 0);
    expect(tagged + untagged).toBe(spent);
  }
  expect(traceExpenseLabel(l.db, l.categories.Fare)).toEqual({ spent: 0, untagged: 0, incomes: [], expenses: [] });
});
