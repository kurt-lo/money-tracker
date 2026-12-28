import { screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { Alert } from 'react-native';

import type { Database } from '@/ledger/database';
import { createEntry } from '@/ledger/entries';
import { openNodeDatabase } from '@/ledger/testing/node-database';

import { answer, choose, openTab, press, type } from './helpers/app';

let mockDb: Database;
jest.mock('@expo-google-fonts/onest', () => ({ useFonts: () => [true, null] }));
jest.mock('expo-crypto', () => jest.requireActual('node:crypto'));
jest.mock('@/ledger/expo-database', () => ({ openPhoneDatabase: () => mockDb }));

async function addAccount(kind: string, name: string, start = '') {
  await press('Add an account');
  await choose(kind);
  await type('Name', name);
  if (start) await type(kind === 'Credit card' ? 'Amount you already owe' : 'Money in it now', start);
  await press('Save account');
}

beforeEach(async () => {
  mockDb = openNodeDatabase();
  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  await renderRouter('./src/app', { initialUrl: '/' });
  await press('Accounts, labels and backup');
});

test('accounts keep money and card debt separate', async () => {
  await addAccount('Cash', 'Wallet', '11,240');
  await addAccount('Credit card', 'BPI card', '2500');
  await press('Back');
  expect(screen.getByText('Total money')).toBeTruthy();
  // The total, the account and the starting balance.
  expect(screen.getAllByText('₱11,240')).toHaveLength(3);
  expect(screen.getByText('₱2,500 owed')).toBeTruthy();
  expect(screen.getByText('₱2,500')).toBeTruthy();
});

test('an account can be renamed, and explains a problem without closing', async () => {
  await addAccount('E-wallet', 'GCash', 'abc');
  expect(screen.getByRole('alert')).toHaveTextContent(/such as 1,500/);
  await type('Money in it now', '100');
  await press('Save account');
  await press(/GCash/);
  await type('Name', ' ');
  await press('Save name');
  expect(screen.getByRole('alert')).toHaveTextContent('Enter a name.');
  await type('Name', 'Maya');
  await press('Save name');
  expect(screen.getByRole('button', { name: /Maya/ })).toBeTruthy();
});

test('an account is archived only at zero', async () => {
  await addAccount('Bank', 'Full', '5');
  await addAccount('Bank', 'Empty');
  await press(/Full/);
  await press('Archive account');
  await answer('Archive');
  expect(screen.getByRole('alert')).toHaveTextContent(/must be zero/);
  await press('Cancel');
  await press(/Empty/);
  await press('Archive account');
  await answer('Archive');
  expect(screen.getByText('Archived')).toBeTruthy();
  expect(screen.queryByRole('button', { name: /Empty/ })).toBeNull();
});

test('own expense labels can be added, renamed and archived while past expenses keep them', async () => {
  await addAccount('Cash', 'Wallet', '100');
  await press('Add an expense label');
  await type('Name', 'food');
  await press('Save label');
  expect(screen.getByRole('alert')).toHaveTextContent(/already have a label/);
  await type('Name', 'Helth');
  await press('Save label');
  await press('Helth');
  expect(screen.getByText('Nothing has been spent with this label yet.')).toBeTruthy();
  await press('Change this label');
  await type('Name', 'Health');
  await press('Save name');
  expect(screen.getByRole('header', { name: 'Health' })).toBeTruthy();
  await press('Back');

  const [{ id }] = mockDb.all<{ id: string }>("select id from categories where name = 'Health'");
  const [account] = mockDb.all<{ id: string }>('select id from accounts');
  createEntry(mockDb, {
    id: 'e', kind: 'expense', amount: 1, date: '2026-12-25', accountId: account.id, categoryId: id,
  });
  await press('Health');
  await press('Change this label');
  await press('Archive label');
  await answer('Archive');
  expect(screen.getByText('Archived')).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Change this label' })).toBeNull();
  await press('Back');
  expect(screen.getByRole('button', { name: /Health.*Expense label/ })).toBeTruthy();
  expect(mockDb.all("select category_id from entries where id = 'e'")).toEqual([{ category_id: id }]);
  // Built-in labels open their totals but cannot be changed.
  await press(/Food/);
  expect(screen.queryByRole('button', { name: 'Change this label' })).toBeNull();
});

test('the tabs and the Add entry button open their screens', async () => {
  await press('Back');
  const tabs = { History: 'History', Paydays: 'Paydays', Home: /Total money/ };
  for (const [name, header] of Object.entries(tabs)) {
    await openTab(name);
    expect(screen.getByRole('tab', { selected: true })).toBe(screen.getByRole('tab', { name }));
    expect(screen.getByRole('header', { name: header })).toBeTruthy();
  }
  await press('Add entry');
  expect(screen.getByRole('header', { name: 'Add entry' })).toBeTruthy();
});

test('accounts, labels and backup open from the menu button on Home', async () => {
  expect(screen.getByRole('header', { name: 'Accounts and labels' })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Salary' })).toBeTruthy();
  await press(/^Backup and restore/);
  expect(screen.getByRole('header', { name: 'Backup and restore' })).toBeTruthy();
  await press('Back');
  await press('Add an income label');
  await press('Cancel');
  expect(screen.getByRole('header', { name: 'Accounts and labels' })).toBeTruthy();
});
