import { screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';

import { listPaidFor, listPaydays, listUntagged, untaggedTotal } from '@/ledger/paydays';
import { type NamedEntry, openNamedLedger } from '@/ledger/testing/named-ledger';

import { choose, openTab, press } from './helpers/app';

let mockLedger: ReturnType<typeof openNamedLedger>;
jest.mock('@expo-google-fonts/onest', () => ({ useFonts: () => [true, null] }));
jest.mock('expo-crypto', () => jest.requireActual('node:crypto'));
jest.mock('@/ledger/expo-database', () => ({ openPhoneDatabase: () => mockLedger.db }));

const expense = (id: string, category: string, amount: number, nov1: number, more: Partial<NamedEntry> = {}): NamedEntry => ({
  id, kind: 'expense', category, amount, date: '2026-12-25', account: 'GCash',
  tags: nov1 ? [{ income: 'nov1', amount: nov1 }] : [], ...more,
});

beforeEach(async () => {
  mockLedger = openNamedLedger();
  mockLedger.account('BPI', 'bank');
  mockLedger.account('GCash', 'ewallet');
  const entries: NamedEntry[] = [
    { id: 'nov1', kind: 'income', type: 'salary', amount: 1500000, date: '2026-11-01', account: 'BPI' },
    { id: 'nov15', kind: 'income', type: 'salary', amount: 30000, date: '2026-11-15', account: 'BPI' },
    expense('bill', 'Bills', 500000, 500000, { note: 'Meralco' }),
    expense('food', 'Food', 808500, 808500),
    // 500 split as 200 and 300, which uses up November 15.
    expense('split', 'Food', 50000, 20000, {
      note: 'Dinner', tags: [{ income: 'nov1', amount: 20000 }, { income: 'nov15', amount: 30000 }],
    }),
    { id: 'move', kind: 'transfer', amount: 100, date: '2026-12-25', account: 'BPI', to: 'GCash',
      fee: { id: 'fee', amount: 1500, tags: [{ income: 'nov1', amount: 1500 }] } },
    expense('loose', 'Fare', 10000, 0, { note: 'Taxi' }),
    expense('partly', 'Other', 60000, 50000),
  ];
  entries.forEach(mockLedger.create);
  await renderRouter('./src/app', { initialUrl: '/' });
  await openTab('Paydays');
});

test('label totals and expenses add up to what was spent from each income', () => {
  for (const p of listPaydays(mockLedger.db)) {
    const sum = (list: { amount: number }[]) => list.reduce((total, x) => total + x.amount, 0);
    expect(sum(p.categories)).toBe(p.spent);
    expect(p.left + p.spent).toBe(p.amount);
    expect(sum(listPaidFor(mockLedger.db, p.id).map((e) => ({ amount: e.part })))).toBe(p.spent);
  }
  expect(listUntagged(mockLedger.db).map((e) => e.part)).toEqual([10000, 10000]);
  expect(untaggedTotal(mockLedger.db)).toBe(mockLedger.totals().untagged);
});

test('tracing a salary shows what is left, its labels and its expenses', async () => {
  await press(/Salary, Nov 1.*₱1,200 left of ₱15,000/);
  expect(screen.getByRole('header', { name: 'Salary, Nov 1' })).toBeTruthy();
  expect(screen.getByText('left of ₱15,000 stored in BPI')).toBeTruthy();
  expect(screen.getByText('₱13,800')).toBeTruthy();
  expect(screen.getByText('₱8,285')).toBeTruthy();
  expect(screen.getByRole('button', { name: /Meralco.*Bills, GCash, Dec 25.*₱5,000/ })).toBeTruthy();
  expect(screen.getByRole('button', { name: /Dinner.*part of a ₱500 expense.*₱200/ })).toBeTruthy();
  await press(/Transfer fee/);
  expect(screen.getByRole('button', { name: 'Save transfer' })).toBeTruthy();
});

test('an untagged expense can be tagged later', async () => {
  await press(/Untagged spending.*₱200/);
  await press(/Taxi.*₱100/);
  await press(/Came from/);
  await choose(/Salary, Nov 1/);
  await press('Save expense');
  expect(screen.queryByRole('button', { name: /Taxi/ })).toBeNull();
  expect(screen.getByRole('button', { name: /Other.*part of a ₱600 expense.*₱100/ })).toBeTruthy();
  expect(mockLedger.left().nov1).toBe(110000);
});

test('Paydays opens on money left, and used up incomes are on their own', async () => {
  expect(screen.getByRole('radio', { name: 'Money left' })).toBeChecked();
  expect(screen.getByText('left from 1 income')).toBeTruthy();
  expect(screen.queryByRole('button', { name: /Salary, Nov 15/ })).toBeNull();
  await choose('Used up');
  expect(screen.getByRole('button', { name: /Salary, Nov 15.*₱0 left of ₱300/ })).toBeTruthy();
  expect(screen.queryByRole('button', { name: /Salary, Nov 1 / })).toBeNull();
  expect(screen.queryByRole('button', { name: /Untagged spending/ })).toBeNull();
});
