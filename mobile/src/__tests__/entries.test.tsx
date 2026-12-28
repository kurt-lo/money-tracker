import { act, fireEvent, screen, within } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { Alert } from 'react-native';

import { today } from '@/ledger/dates';
import { type NamedEntry, openNamedLedger } from '@/ledger/testing/named-ledger';

import { answer, choose, openTab, press, type } from './helpers/app';

let mockLedger: ReturnType<typeof openNamedLedger>;
jest.mock('@expo-google-fonts/onest', () => ({ useFonts: () => [true, null] }));
jest.mock('expo-crypto', () => jest.requireActual('node:crypto'));
jest.mock('@/ledger/expo-database', () => ({ openPhoneDatabase: () => mockLedger.db }));
jest.mock('@/components/pick-date', () => ({
  pickDate: (_date: string, onPick: (date: string) => void) => onPick('2026-11-20'),
}));

const income = (id: string, amount: number, date: string): NamedEntry =>
  ({ id, kind: 'income', type: 'salary', amount, date, account: 'BPI' });
const expense = (id: string, amount: number, tags: NamedEntry['tags'], note?: string): NamedEntry =>
  ({ id, kind: 'expense', category: 'Food', amount, date: today(), account: 'GCash', tags, note });

async function start(...entries: NamedEntry[]) {
  mockLedger = openNamedLedger();
  mockLedger.account('BPI', 'bank');
  mockLedger.account('GCash', 'ewallet');
  mockLedger.account('Card', 'credit_card');
  entries.forEach(mockLedger.create);
  await renderRouter('./src/app', { initialUrl: '/' });
}
async function keys(amount: string) {
  for (const key of amount) await press(key === '.' ? 'Decimal point' : key);
}

beforeEach(() => void jest.spyOn(Alert, 'alert').mockImplementation(() => {}));

test('an expense comes from the oldest income with money left', async () => {
  await start(income('nov15', 700000, '2026-11-15'), income('nov1', 145000, '2026-11-01'));
  await press('Add entry');
  await keys('250');
  expect(screen.getByRole('button', { name: /Came from.*Salary, Nov 1.*₱1,200 left/ })).toBeTruthy();
  await press('Save expense');
  expect(screen.getByRole('alert')).toHaveTextContent('Choose a label.');
  await choose('Food');
  await press('Save expense');
  expect(mockLedger.left()).toEqual({ nov1: 120000, nov15: 700000 });
});

test('the owner can choose another income, or none', async () => {
  await start(income('nov1', 145000, '2026-11-01'), income('nov15', 700000, '2026-11-15'));
  await press('Add entry');
  await keys('250');
  await choose('Food');
  await press(/Came from/);
  await choose(/Salary, Nov 15/);
  await press('Save expense');
  expect(mockLedger.left()).toEqual({ nov1: 145000, nov15: 675000 });

  await press('Add entry');
  await keys('100');
  await choose('Food');
  await press(/Came from/);
  await choose('No income');
  await press('Save expense');
  expect(mockLedger.totals().untagged).toBe(10000);
});

test('proposes the rest from the next income, and leaves what is not covered untagged', async () => {
  await start(income('nov1', 20000, '2026-11-01'), income('nov15', 40000, '2026-11-15'));
  await press('Add entry');
  await keys('500');
  expect(screen.getByRole('button', { name: /₱200 from Salary, Nov 1.*₱300 from Salary, Nov 15/ })).toBeTruthy();
  await press('Delete digit');
  await keys('00');
  expect(screen.getByRole('button', { name: /₱4,400 untagged/ })).toBeTruthy();
  await choose('Food');
  await press('Save expense');
  expect(mockLedger.left()).toEqual({ nov1: 0, nov15: 0 });
  expect(mockLedger.totals().untagged).toBe(440000);
});

test('income and a transfer with a fee update Home', async () => {
  await start();
  await press('Add entry');
  await choose('Income');
  await keys('15000');
  await press(/Stored in/);
  expect(screen.queryByRole('radio', { name: 'Card' })).toBeNull();
  await choose('BPI');
  await press(/Date/);
  await press('Save income');
  expect(screen.getByRole('header', { name: /₱15,000/ })).toBeTruthy();

  await press('Add entry');
  await choose('Transfer');
  await keys('1000');
  await press('Save transfer');
  expect(screen.getByRole('alert')).toHaveTextContent('Choose an account.');
  await press(/^To/);
  await choose('GCash');
  await type('Fee (optional)', '15');
  expect(screen.getByRole('button', { name: /Fee came from.*Salary, Nov 20.*₱14,985 left/ })).toBeTruthy();
  await press('Save transfer');
  expect(screen.getByRole('header', { name: /₱14,985/ })).toBeTruthy();
  expect(mockLedger.balances()).toEqual({ BPI: 1398500, GCash: 100000, Card: 0 });
  expect(mockLedger.totals()).toMatchObject({ spent: 1500, unspent: 1498500 });

  // Paying by card adds debt. Paying the card moves money and is not spending.
  await press('Add entry');
  await keys('480.5');
  await choose('Food');
  await press(/Paid with/);
  await choose('Card');
  await press('Save expense');
  expect(screen.getByText('₱480.50 owed')).toBeTruthy();
  expect(screen.getByRole('header', { name: /₱14,985.*Card debt ₱480.50/ })).toBeTruthy();
});

test('history lists days with their spending and leaves transfers out of it', async () => {
  await start(
    income('nov1', 1500000, '2026-11-01'),
    expense('lunch', 25000, [{ income: 'nov1', amount: 25000 }], 'Lunch'),
    { id: 'move', kind: 'transfer', amount: 200000, date: today(), account: 'BPI', to: 'GCash' },
  );
  await openTab('History');
  expect(screen.getByRole('header', { name: 'Today' })).toBeTruthy();
  expect(screen.getByText('₱250 spent')).toBeTruthy();
  expect(screen.getByRole('button', { name: /BPI to GCash.*not spending.*₱2,000/ })).toBeTruthy();
  expect(screen.getByRole('button', { name: /Lunch.*Food, GCash, from Salary, Nov 1.*₱250/ })).toBeTruthy();
  expect(screen.getByRole('button', { name: /Salary.*BPI.*\+₱15,000/ })).toBeTruthy();
  // Each kind has its own icon as well as its own words.
  for (const [name, icon] of [[/BPI to GCash/, 'transfer'], [/Lunch/, 'food'], [/Salary.*\+/, 'income']] as const) {
    expect(within(screen.getByRole('button', { name })).getByTestId(`icon-${icon}`, { includeHiddenElements: true })).toBeTruthy();
  }
});

test('correcting an amount updates its account, spending and income', async () => {
  await start(income('nov1', 25000, '2026-11-01'), expense('a', 25000, [{ income: 'nov1', amount: 25000 }], 'Lunch'));
  await openTab('History');
  await press(/Lunch/);
  // The 250 this expense already uses counts as available to it.
  await press('Delete digit');
  await press('Delete digit');
  await keys('00');
  expect(screen.getByRole('button', { name: /₱50 left after this/ })).toBeTruthy();
  await press('Save expense');
  expect(screen.getByText('₱200 spent')).toBeTruthy();
  expect(mockLedger.balances().GCash).toBe(-20000);
  expect(mockLedger.left()).toEqual({ nov1: 5000 });
});

test('changing only the note keeps a split as it was', async () => {
  await start(
    income('nov1', 100000, '2026-11-01'),
    income('nov15', 100000, '2026-11-15'),
    expense('a', 50000, [{ income: 'nov15', amount: 10000 }, { income: 'nov1', amount: 30000 }]),
  );
  await openTab('History');
  await press(/Food/);
  await press(/^Note.*None/);
  await type('Note (optional)', 'Dinner');
  await press('Save expense');
  expect(screen.getByRole('button', { name: /Dinner/ })).toBeTruthy();
  expect(mockLedger.left()).toEqual({ nov1: 70000, nov15: 90000 });
  expect(mockLedger.totals().untagged).toBe(10000);
});

test('deleting asks first, and a deleted income leaves its expenses untagged', async () => {
  await start(income('nov1', 100000, '2026-11-01'), expense('a', 30000, [{ income: 'nov1', amount: 30000 }]));
  await openTab('History');
  await press(/Salary.*BPI/);
  await press('Delete entry');
  await answer('Cancel');
  expect(mockLedger.count('entries')).toBe(2);
  await answer('Delete');
  expect(mockLedger.count('entries')).toBe(1);
  expect(screen.getByRole('button', { name: /Food.*untagged/ })).toBeTruthy();
});

test('a fee opens its transfer, and a starting balance can be corrected', async () => {
  await start({
    id: 't', kind: 'transfer', amount: 100000, date: today(), account: 'BPI', to: 'GCash', fee: { id: 'f', amount: 1500 },
  });
  mockLedger.account('Wallet', 'cash', 5000);
  await openTab('History');
  await press(/Transfer fee/);
  expect(screen.getByLabelText('Fee (optional)').props.value).toBe('15');
  await type('Fee (optional)', '');
  await press('Save transfer');
  expect(mockLedger.totals().spent).toBe(0);

  await press(/Starting balance.*Wallet/);
  await keys('0');
  await press('Save changes');
  expect(mockLedger.balances().Wallet).toBe(50000);
});

test('Save stays outside the scrolling part, and two taps save one expense', async () => {
  await start();
  await press('Add entry');
  await keys('20');
  await choose('Fare');
  await press(/^Note.*None/);
  await type('Note (optional)', 'Jeepney');
  await press(/Paid with/);
  expect(screen.getByLabelText('Amount ₱20')).toBeTruthy();
  expect(screen.getByRole('radio', { name: 'Fare' })).toBeChecked();
  expect(screen.getByRole('button', { name: /^Note.*Jeepney/ })).toBeTruthy();
  const save = screen.getByRole('button', { name: 'Save expense' });
  const scrolling = screen.getByLabelText('Amount ₱20').parent!;
  expect(within(scrolling).queryByRole('button', { name: 'Save expense' })).toBeNull();
  await act(async () => {
    fireEvent.press(save);
    fireEvent.press(save);
  });
  expect(mockLedger.count('entries')).toBe(1);
  expect(mockLedger.totals().spent).toBe(2000);
});
