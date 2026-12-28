import { screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';

import { type NamedEntry, openNamedLedger } from '@/ledger/testing/named-ledger';

import { choose, openTab, press, type } from './helpers/app';

let mockLedger: ReturnType<typeof openNamedLedger>;
jest.mock('@expo-google-fonts/onest', () => ({ useFonts: () => [true, null] }));
jest.mock('expo-crypto', () => jest.requireActual('node:crypto'));
jest.mock('@/ledger/expo-database', () => ({ openPhoneDatabase: () => mockLedger.db }));

const income = (id: string, label: string, amount: number, date: string, note?: string): NamedEntry =>
  ({ id, kind: 'income', type: label, amount, date, account: 'BPI', note });
const food = (id: string, amount: number, tags: Record<string, number>): NamedEntry => ({
  id, kind: 'expense', category: 'Food', amount, date: '2026-12-20', account: 'GCash',
  tags: Object.entries(tags).map(([from, part]) => ({ income: from, amount: part })),
});

async function start(labels: string[], ...entries: NamedEntry[]) {
  mockLedger = openNamedLedger();
  mockLedger.account('BPI', 'bank');
  mockLedger.account('GCash', 'ewallet');
  labels.forEach(mockLedger.incomeLabel);
  entries.forEach(mockLedger.create);
  await renderRouter('./src/app', { initialUrl: '/' });
}
async function keys(digits: string) {
  for (const key of digits) await press(key);
}

test('two gifts on one day are told apart by their notes', async () => {
  await start(['Gift'],
    income('a', 'Gift', 100000, '2026-12-25', 'Tita'), income('b', 'Gift', 100000, '2026-12-25', 'Ninong'));
  expect(screen.getByRole('button', { name: /Gift, Dec 25 \(Tita\)/ })).toBeTruthy();
  await openTab('Paydays');
  for (const note of ['Tita', 'Ninong']) {
    expect(screen.getByRole('button', { name: new RegExp(`Gift, Dec 25 \\(${note}\\).*₱1,000 left`) })).toBeTruthy();
  }
  await press(/\(Ninong\)/);
  expect(screen.getByRole('header', { name: 'Gift, Dec 25' })).toBeTruthy();
  expect(screen.getByText('Ninong')).toBeTruthy();
  await press('Back');
  await openTab('Home');
  await press('Add entry');
  await keys('5');
  await choose('Food');
  await press(/Came from/);
  await choose(/Gift, Dec 25 \(Ninong\)/);
  await press('Save expense');
  expect(mockLedger.left()).toEqual({ a: 100000, b: 99500 });
});

test('a label added in the income form is selected and keeps the amount', async () => {
  await start([]);
  await press('Add entry');
  await choose('Income');
  await keys('1000');
  await press('Add label');
  await type('New label', 'salary');
  await press('Save label');
  expect(screen.getByRole('alert')).toHaveTextContent(/already have a label/);
  await type('New label', 'Freelance');
  await press('Save label');
  expect(screen.queryByLabelText('New label')).toBeNull();
  expect(screen.getByLabelText('Amount ₱1,000')).toBeTruthy();
  await press('Save income');
  expect(mockLedger.db.all(
    'select l.name, e.income_type as type, e.amount from entries e join income_labels l on l.id = e.label_id',
  )).toEqual([{ name: 'Freelance', type: 'extra', amount: 100000 }]);
  await openTab('History');
  await type('Search', 'freelance');
  expect(screen.getByRole('button', { name: /Freelance.*₱1,000/ })).toBeTruthy();
});

test('a label added in the expense form keeps the amount, account and source', async () => {
  await start([], income('a', 'salary', 100000, '2026-11-01'), income('b', 'bonus', 100000, '2026-11-02'));
  await press('Add entry');
  await keys('250');
  await press(/Paid with/);
  await choose('GCash');
  await press(/Came from/);
  await choose(/Bonus, Nov 2/);
  await press('Add label');
  await type('New label', 'Health');
  await press('Save label');
  await press('Save expense');
  expect(mockLedger.left()).toEqual({ a: 100000, b: 75000 });
  expect(mockLedger.db.all(
    `select c.name as label, a.name as account from entries e join categories c on c.id = e.category_id
     join accounts a on a.id = e.account_id`,
  )).toEqual([{ label: 'Health', account: 'GCash' }]);
});

test('an existing income can move to another label', async () => {
  await start(['Gift'], income('a', 'extra', 100000, '2026-12-10'), food('f', 40000, { a: 40000 }));
  await openTab('Paydays');
  await press(/Extra, Dec 10/);
  await press('Change this income');
  await choose('Gift');
  await press('Save income');
  expect(screen.getByRole('header', { name: 'Gift, Dec 10' })).toBeTruthy();
  expect(mockLedger.left()).toEqual({ a: 60000 });
});

test('an income label shows its total, its spending and its incomes', async () => {
  await start(['Freelance', 'Raket'],
    income('a', 'Freelance', 100000, '2026-12-10'), income('b', 'Freelance', 200000, '2026-12-12'),
    food('f', 46000, { a: 46000 }), food('g', 50000, { b: 50000 }));
  await openTab('Paydays');
  await choose('By label');
  expect(screen.queryByRole('button', { name: /Raket/ })).toBeNull();
  await press(/^Freelance.*₱2,040 left.*₱3,000/);
  expect(screen.getByText('₱2,040')).toBeTruthy();
  expect(screen.getByText('left of ₱3,000 that came in')).toBeTruthy();
  // The Food total and the total spent.
  expect(screen.getAllByText('₱960')).toHaveLength(2);
  expect(screen.getByRole('button', { name: /Freelance, Dec 10/ })).toBeTruthy();
  expect(screen.getByRole('button', { name: /Freelance, Dec 12/ })).toBeTruthy();
  await press('Back');
  await openTab('Home');
  await press('Accounts, labels and backup');
  await press('Raket');
  expect(screen.getByText('No money has come in with this label yet.')).toBeTruthy();
});

test('an expense label shows which incomes paid for it', async () => {
  await start(['Freelance'],
    income('pay', 'salary', 1500000, '2026-11-01'), income('job', 'Freelance', 200000, '2026-12-10'),
    food('f', 460000, { pay: 300000, job: 160000 }), food('g', 10000, {}));
  await openTab('History');
  await type('Search', 'food');
  await press(/^Food.*₱4,700$/);
  expect(screen.getByText('spent, all dates')).toBeTruthy();
  expect(screen.getByText('₱4,700')).toBeTruthy();
  expect(screen.getByRole('button', { name: /Salary, Nov 1.*₱3,000/ })).toBeTruthy();
  expect(screen.getByRole('button', { name: /Freelance, Dec 10.*₱1,600/ })).toBeTruthy();
  expect(screen.getByText('Untagged')).toBeTruthy();
  expect(screen.getByRole('button', { name: /Food.*GCash, Dec 20.*₱4,600/ })).toBeTruthy();
});
