import { renameAccount } from '../accounts';
import { renameLabel } from '../labels';
import { dayName } from '../dates';
import { updateEntry } from '../entries';
import { displayPesos, displayTyped, formatPesos, parsePesos, pressKey, typedPesos } from '../money';
import { listHistory } from '../queries';
import { type NamedEntry, openNamedLedger } from '../testing/named-ledger';

let l: ReturnType<typeof openNamedLedger>;
type Tags = NamedEntry['tags'];
const expense = (id: string, amount: number, tags: Tags, more: Partial<NamedEntry> = {}): NamedEntry =>
  ({ id, kind: 'expense', category: 'Food', amount, date: '2026-12-25', account: 'bpi', tags, ...more });
const income = (id: string, amount: number, date = '2026-11-01'): NamedEntry =>
  ({ id, kind: 'income', type: 'salary', amount, date, account: 'bpi' });
const transfer = (fee?: NamedEntry['fee']): NamedEntry =>
  ({ id: 't', kind: 'transfer', amount: 1000, date: '2026-12-25', account: 'bpi', to: 'gcash', fee });

beforeEach(() => {
  l = openNamedLedger();
  l.account('bpi', 'bank');
  l.account('gcash', 'ewallet');
  l.create(income('nov1', 15000));
});

test('saving the same entry again keeps one copy', () => {
  const e = expense('a', 500, [{ income: 'nov1', amount: 500 }]);
  expect(l.create(e)).toBe('created');
  expect(l.create(e)).toBe('exists');
  expect(l.count('entries')).toBe(2);
  expect(l.left()).toEqual({ nov1: 14500 });

  const t = transfer({ id: 'f', amount: 15, tags: [{ income: 'nov1', amount: 15 }] });
  expect(l.create(t)).toBe('created');
  expect(l.create(t)).toBe('exists');
  expect(l.balances()).toEqual({ bpi: 13485, gcash: 1000 });
  expect(l.totals().spent).toBe(515);
});

test('a failed save leaves nothing behind', () => {
  const nov1 = (amount: number) => [{ income: 'nov1', amount }];
  expect(() => l.create(expense('a', 20000, nov1(20000)))).toThrow('The income from November 1 has only ₱150.00 left.');
  expect(() => l.create(expense('b', 100, [{ income: 'missing', amount: 100 }]))).toThrow('no longer exists');
  expect(() => l.create(expense('c', 100, nov1(200)))).toThrow('more than the expense');
  expect(() => l.create(transfer({ id: 'f', amount: 20000, tags: nov1(20000) }))).toThrow('left');
  expect(l.count('entries')).toBe(1);
  expect(l.count('allocations')).toBe(0);
  expect(l.balances()).toEqual({ bpi: 15000, gcash: 0 });
});

test('a failed edit keeps the old details and tags', () => {
  l.create(expense('a', 300, [{ income: 'nov1', amount: 300 }]));
  expect(() => l.update(expense('a', 400, [{ income: 'nov1', amount: 500 }]))).toThrow('more than');
  expect(l.left()).toEqual({ nov1: 14700 });
  expect(l.totals().spent).toBe(300);
});

test('explains missing or invalid choices', () => {
  expect(() => l.create(expense('a', 0, []))).toThrow('Enter an amount');
  expect(() => l.create(expense('a', 0.5, []))).toThrow('Enter an amount');
  expect(() => l.create(expense('a', 1, [], { category: undefined }))).toThrow();
  expect(() => l.create(expense('a', 1, [], { account: 'none' }))).toThrow('Choose an account.');
  expect(() => l.create(expense('a', 1, [], { note: 'x'.repeat(501) }))).toThrow('500');
  expect(() => l.create({ ...transfer(), to: 'bpi' })).toThrow('two different');
  expect(() => l.create({ ...income('x', 1), type: 'starting_balance' })).toThrow('Choose a label');
  l.account('card', 'credit_card');
  expect(() => l.create({ ...income('x', 1), account: 'card' })).toThrow('bank, e-wallet or cash');
  expect(l.count('entries')).toBe(1);
});

test('an expense can be saved untagged and tagged later', () => {
  l.create(expense('a', 100, []));
  expect(l.totals().untagged).toBe(100);
  l.update(expense('a', 100, [{ income: 'nov1', amount: 100 }]));
  expect(l.totals().untagged).toBe(0);
});

test('correcting an amount updates the balance, spending and income', () => {
  l.create(expense('a', 250, [{ income: 'nov1', amount: 250 }]));
  l.update(expense('a', 200, [{ income: 'nov1', amount: 200 }]));
  expect(l.balances()).toEqual({ bpi: 14800, gcash: 0 });
  expect(l.left()).toEqual({ nov1: 14800 });
  expect(l.totals().spent).toBe(200);
});

test('an income cannot drop below what is already used', () => {
  l.create(expense('a', 13800, [{ income: 'nov1', amount: 13800 }]));
  expect(() => l.update(income('nov1', 10000))).toThrow('₱138.00 of this income is already used');
  l.update(income('nov1', 13800));
  expect(l.left()).toEqual({ nov1: 0 });
});

test('a starting balance can be corrected but keeps its kind', () => {
  l.account('cash', 'cash', 1000);
  const start = { id: l.id('start:cash'), amount: 1200, date: '2026-10-01' };
  updateEntry(l.db, { ...start, kind: 'starting' });
  expect(l.balances().cash).toBe(1200);
  expect(() => l.update({ ...income('start:cash', 1), account: 'cash' })).toThrow('kind');
  expect(() => updateEntry(l.db, { ...start, id: l.id('nov1'), kind: 'starting' })).toThrow('kind');
});

test('deleting an income keeps its expenses, untagged', () => {
  l.create(expense('a', 300, [{ income: 'nov1', amount: 300 }]));
  l.remove('nov1');
  expect(l.count('entries')).toBe(1);
  expect(l.totals().untagged).toBe(300);
});

test('a transfer fee changes and disappears with its transfer', () => {
  l.create(transfer({ id: 'f', amount: 15 }));
  expect(() => l.remove('f')).toThrow('editing its transfer');
  l.update(transfer({ id: 'f', amount: 25 }));
  expect(l.totals().spent).toBe(25);
  l.update(transfer());
  expect(l.totals().spent).toBe(0);
  l.update(transfer({ id: 'f2', amount: 10 }));
  l.remove('t');
  expect(l.balances()).toEqual({ bpi: 15000, gcash: 0 });
});

test('accounts archive only at zero and then stay at zero', () => {
  expect(() => l.archiveAccount('bpi')).toThrow('must be zero');
  l.create(expense('a', 15000, [{ income: 'nov1', amount: 15000 }]));
  l.archiveAccount('bpi');
  expect(l.count('entries')).toBe(2);
  expect(() => l.create(expense('b', 100, []))).toThrow('archived');
  expect(() => l.remove('a')).toThrow('must stay at zero');
  l.update(expense('a', 15000, [{ income: 'nov1', amount: 15000 }], { note: 'Rent' }));
});

test('own categories can be archived and stay on old expenses; default ones cannot', () => {
  l.category('Health');
  l.create(expense('a', 100, [], { category: 'Health' }));
  l.archiveCategory('Health');
  const [row] = l.db.all<{ category_id: string }>('select category_id from entries where id = ?', [l.id('a')]);
  expect(row.category_id).toBe(l.categories.Health);
  expect(() => l.create(expense('b', 100, [], { category: 'Health' }))).toThrow('archived');
  expect(() => l.archiveCategory('Other')).toThrow('you added');
  expect(() => renameLabel(l.db, 'expense', l.categories.Food, 'Meals')).toThrow('you added');
});

test('names are unique whatever their letter case, and free again once archived', () => {
  expect(() => l.category(' food ')).toThrow('already have a label');
  l.category('Niño');
  expect(() => l.category('NIÑO')).toThrow('already have a label');
  renameLabel(l.db, 'expense', l.id('Niño'), 'niño');
  expect(() => renameAccount(l.db, l.id('gcash'), 'BPI')).toThrow('already have an account');
  expect(() => renameAccount(l.db, l.id('gcash'), ' ')).toThrow('Enter a name');
  l.archiveAccount('gcash');
  renameAccount(l.db, l.id('bpi'), 'GCash');
});

test('formats pesos', () => {
  expect([5, 15000, 123456789, -250000].map(formatPesos)).toEqual(['₱0.05', '₱150.00', '₱1,234,567.89', '-₱2,500.00']);
});

test('reads and shows amounts as the owner writes them', () => {
  expect(['1,500', '99.5', ' ₱0.05 ', '20.'].map(parsePesos)).toEqual([150000, 9950, 5, 2000]);
  expect(['', '.', '1.234', '-5', 'abc'].map(parsePesos)).toEqual([null, null, null, null, null]);
  expect([145000, 9950].map(displayPesos)).toEqual(['₱1,450', '₱99.50']);
});

test('the keypad only builds valid amounts', () => {
  const typed = (keys: string) => [...keys].reduce((t, k) => pressKey(t, k === '<' ? 'delete' : k), '');
  expect(['0012', '1.234', '.5', '1..2', '12<3', '<'].map(typed)).toEqual(['12', '1.23', '0.5', '1.2', '13', '']);
  expect(['', '1234.5', '1000000'].map(displayTyped)).toEqual(['₱0', '₱1,234.5', '₱1,000,000']);
  expect([123450, 100000].map(typedPesos)).toEqual(['1234.50', '1000']);
});

test('history pages never cut a day short', () => {
  for (const n of [1, 2, 3]) l.create(expense(`d${n}`, 10, [], { date: `2026-12-0${n}` }));
  l.create(expense('d3b', 10, [], { date: '2026-12-03' }));
  const page = listHistory(l.db, 1);
  expect(page.days).toMatchObject([{ date: '2026-12-03', spent: 20 }]);
  expect(page.days[0].entries).toHaveLength(2);
  expect(page.more).toBe(true);
  expect(listHistory(l.db, 50)).toMatchObject({ more: false, days: { length: 4 } });
});

test('names days in Philippine time', () => {
  const now = new Date('2026-12-24T17:00:00Z');
  expect(['2026-12-25', '2026-12-24', '2026-11-01', '2025-11-01'].map((d) => dayName(d, now)))
    .toEqual(['Today', 'Yesterday', 'Nov 1', 'Nov 1, 2025']);
});
