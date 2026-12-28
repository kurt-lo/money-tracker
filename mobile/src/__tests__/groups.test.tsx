import { fireEvent, screen, within } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';

import * as queries from '@/ledger/queries';
import { type NamedEntry, openNamedLedger } from '@/ledger/testing/named-ledger';

import { choose, openTab } from './helpers/app';

let mockLedger: ReturnType<typeof openNamedLedger>;
jest.mock('@expo-google-fonts/onest', () => ({ useFonts: () => [true, null] }));
jest.mock('expo-crypto', () => jest.requireActual('node:crypto'));
jest.mock('@/ledger/expo-database', () => ({ openPhoneDatabase: () => mockLedger.db }));

const income = (id: string, amount: number, date: string): NamedEntry =>
  ({ id, kind: 'income', type: 'salary', amount, date, account: 'BPI' });
const expense = (id: string, category: string, amount: number, date = '2026-12-20'): NamedEntry =>
  ({ id, kind: 'expense', category, amount, date, account: 'BPI' });

async function start(...entries: NamedEntry[]) {
  mockLedger = openNamedLedger();
  mockLedger.account('BPI', 'bank');
  mockLedger.category('Health');
  entries.forEach(mockLedger.create);
  await renderRouter('./src/app', { initialUrl: '/' });
}

test('the money left in every income is added up, and an empty group says so', async () => {
  await start(
    income('a', 120000, '2026-11-01'), income('b', 700000, '2026-11-15'), income('c', 87000, '2026-12-24'),
    expense('x', 'Food', 33000),
  );
  await openTab('Paydays');
  expect(screen.getByText('₱9,070')).toBeTruthy();
  expect(screen.getByText('left from 3 incomes')).toBeTruthy();
  expect(screen.getByRole('button', { name: /Untagged spending.*₱330/ })).toBeTruthy();
  await choose('Used up');
  expect(screen.getByText('No income is used up yet.')).toBeTruthy();
});

test('built-in labels have icons and an own label shows its first letter', async () => {
  await start(...['Food', 'Fare', 'Bills', 'Other', 'Health'].map((name) => expense(name, name, 100)));
  await openTab('History');
  const row = (name: string) => within(screen.getByRole('button', { name: new RegExp(`${name}.*BPI`) }));
  for (const name of ['Food', 'Fare', 'Bills', 'Other']) {
    expect(row(name).getByTestId(`icon-${name.toLowerCase()}`, { includeHiddenElements: true })).toBeTruthy();
  }
  expect(row('Health').getByText('H', { includeHiddenElements: true })).toBeTruthy();
  expect(row('Health').getByText('Health')).toBeTruthy();
});

test('older entries load while scrolling', async () => {
  // One a day, so the first page does not hold them all.
  const days = Array.from({ length: 70 }, (_, i) =>
    new Date(Date.UTC(2026, 8, 1 + i)).toISOString().slice(0, 10));
  await start(...days.map((date, i) => expense(`e${i}`, 'Food', 100 * (i + 1), date)));
  await openTab('History');
  const loaded = jest.spyOn(queries, 'listHistory');
  await fireEvent(screen.getByLabelText('Search'), 'endReached');
  const { days: shown } = loaded.mock.results.at(-1)!.value as ReturnType<typeof queries.listHistory>;
  expect(shown).toHaveLength(70);
  expect(shown.at(-1)!.date).toBe('2026-09-01');
});
