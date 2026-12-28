import { fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';

import { listHistory, spendingIn, totalsBy } from '@/ledger/queries';
import { type NamedEntry, openNamedLedger } from '@/ledger/testing/named-ledger';

import { choose, openTab, press, type } from './helpers/app';

let mockLedger: ReturnType<typeof openNamedLedger>;
let mockPicked: string;
jest.mock('@expo-google-fonts/onest', () => ({ useFonts: () => [true, null] }));
jest.mock('expo-crypto', () => jest.requireActual('node:crypto'));
jest.mock('@/ledger/expo-database', () => ({ openPhoneDatabase: () => mockLedger.db }));
jest.mock('@/components/pick-date', () => ({
  pickDate: (_: string, onPick: (date: string) => void) => onPick(mockPicked),
}));

const expense = (id: string, category: string, amount: number, date: string, account: string, note?: string): NamedEntry =>
  ({ id, kind: 'expense', category, amount, date, account, note });

beforeEach(async () => {
  // 1:00 AM on Friday, December 25 in the Philippines.
  jest.useFakeTimers({ now: new Date('2026-12-24T17:00:00Z'), doNotFake: ['setImmediate', 'queueMicrotask', 'nextTick'] });
  mockLedger = openNamedLedger();
  mockLedger.account('BPI', 'bank');
  mockLedger.account('GCash', 'ewallet');
  mockLedger.account('Niño', 'cash');
  // Accounts made in the same millisecond would have no fixed order.
  mockLedger.db.run("update accounts set created_at = '2026-01-01T00:00:00.000Z' where name = 'BPI'");
  const entries: NamedEntry[] = [
    { id: 'pay', kind: 'income', type: 'salary', amount: 1500000, date: '2026-11-01', account: 'BPI' },
    expense('bill', 'Bills', 500000, '2026-11-28', 'BPI', 'Meralco'),
    expense('sunday', 'Food', 1100, '2026-12-20', 'BPI'),
    expense('monday', 'Food', 48000, '2026-12-21', 'BPI', 'Groceries'),
    expense('yesterday', 'Other', 10000, '2026-12-24', 'GCash'),
    expense('today', 'Food', 25000, '2026-12-25', 'GCash', 'Lunch'),
    expense('fare', 'Fare', 7000, '2026-12-25', 'Niño'),
    { id: 'move', kind: 'transfer', amount: 200000, date: '2026-12-25', account: 'BPI', to: 'GCash',
      fee: { id: 'fee', amount: 1500 } },
  ];
  entries.forEach(mockLedger.create);
  await renderRouter('./src/app', { initialUrl: '/' });
});
afterEach(() => jest.useRealTimers());

const shown = () => screen.queryAllByRole('button', { name: /₱/ }).length;

test('Home shows today and yesterday in Philippine time, paydays and accounts', async () => {
  expect(screen.getByLabelText('Spent today ₱335')).toBeTruthy();
  expect(screen.getByLabelText('Yesterday ₱100')).toBeTruthy();
  expect(screen.getByRole('button', { name: /Salary, Nov 1/ })).toBeTruthy();
  expect(screen.getByText('Today: BPI to GCash, ₱2,000')).toBeTruthy();
  // The first tap brings a card forward and shows its latest entry. The second opens it.
  expect(screen.queryByText(/Fare, ₱70/)).toBeNull();
  await press(/Niño/);
  expect(screen.getByText('Today: Fare, ₱70')).toBeTruthy();
  await press(/Niño/);
  expect(screen.getByLabelText('Name').props.value).toBe('Niño');
});

test('a week starts on Monday, and both breakdowns add up to its total', async () => {
  await openTab('History');
  await choose('This week');
  expect(screen.getByText('₱915')).toBeTruthy();
  expect(screen.getByText('spent, Dec 21 to Dec 27')).toBeTruthy();
  expect(screen.getByText('₱730')).toBeTruthy();
  const spending = spendingIn(mockLedger.db, { range: { from: '2026-12-21', to: '2026-12-27' } });
  for (const key of ['categoryId', 'accountId'] as const) {
    expect(totalsBy(spending, key).reduce((sum, t) => sum + t.amount, 0)).toBe(91500);
  }
  await choose('Today');
  expect(screen.getByText('spent, Today')).toBeTruthy();
});

test('chosen dates include both ends and never run backwards', async () => {
  await openTab('History');
  await press('Filters');
  await choose('Choose dates');
  mockPicked = '2026-12-20';
  await press(/^From/);
  mockPicked = '2026-12-21';
  await press(/^To/);
  // The total, Food and BPI.
  expect(screen.getAllByText('₱491')).toHaveLength(3);
  mockPicked = '2026-11-28';
  await press(/^To/);
  expect(screen.getByText('spent, Nov 28')).toBeTruthy();
  await press('Show entries');
  expect(screen.getByRole('button', { name: 'Filters: Choose dates' })).toBeTruthy();
});

test.each([
  ['meralco', ['bill']],
  ['FOOD', ['today', 'monday', 'sunday']],
  ['salary', ['pay']],
  ['niÑO', ['fare']],
  ['gcash transfer', ['move']],
  ['food gcash', ['today']],
  ['100%', []],
])('searching for %s', (search, expected) => {
  const list = (limit: number) => listHistory(mockLedger.db, limit, { search });
  const ids = list(50).days.flatMap((d) => d.entries.map((e) => e.id));
  expect(ids).toEqual(expected.map(mockLedger.id));
  expect(list(1).more).toBe(expected.length > 1);
});

test('search and filters work together and can be cleared', async () => {
  await openTab('History');
  const all = shown();
  await type('Search', 'food');
  await press('Filters');
  await choose('GCash');
  await press('Show entries');
  // The Food total and the lunch itself.
  expect(shown()).toBe(2);
  expect(screen.getByRole('button', { name: /Lunch/ })).toBeTruthy();
  await press('Filters: GCash');
  await choose('Bills');
  await press('Show entries');
  expect(screen.getByText('Nothing matched.')).toBeTruthy();
  await press('Clear search and filters');
  expect(shown()).toBe(all);
  expect(screen.getByLabelText('Search').props.value).toBe('');
});

test('chosen filters stay when the panel closes, and each can be removed', async () => {
  await openTab('History');
  await press('Filters');
  await choose('Last week');
  await choose('Food');
  await press('Show entries');
  expect(screen.queryByRole('button', { name: 'Show entries' })).toBeNull();
  // The Food total and the one from Sunday.
  expect(shown()).toBe(2);
  expect(screen.getByRole('button', { name: 'Filters: Last week, Food' })).toBeTruthy();
  await press('Remove filter Last week');
  // The Food total and all three.
  expect(shown()).toBe(4);
  await press('Remove filter Food');
  expect(screen.getByRole('button', { name: 'Filters' })).toBeTruthy();
});

test('going back closes only the panel, and Clear keeps the search', async () => {
  await openTab('History');
  await type('Search', 'food');
  await press('Filters');
  await choose('Yesterday');
  await press('Clear');
  await fireEvent(screen.getByRole('button', { name: 'Show entries' }), 'requestClose');
  expect(screen.queryByRole('button', { name: 'Show entries' })).toBeNull();
  expect(screen.getByRole('header', { name: 'History' })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Filters' })).toBeTruthy();
  expect(screen.getByLabelText('Search').props.value).toBe('food');
});
