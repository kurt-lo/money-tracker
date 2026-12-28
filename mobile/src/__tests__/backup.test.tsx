import { screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { Alert } from 'react-native';

import { createBackup } from '@/ledger/backup';
import { openNamedLedger } from '@/ledger/testing/named-ledger';

import { answer, press } from './helpers/app';

let mockLedger: ReturnType<typeof openNamedLedger>;
const mockFiles = { saveToFolder: jest.fn(), shareFile: jest.fn(), pickFile: jest.fn() };
jest.mock('@expo-google-fonts/onest', () => ({ useFonts: () => [true, null] }));
jest.mock('expo-crypto', () => jest.requireActual('node:crypto'));
jest.mock('@/ledger/expo-database', () => ({
  openPhoneDatabase: () => mockLedger.db,
  withTemporaryDatabase: (work: (db: unknown) => unknown) =>
    work(jest.requireActual('@/ledger/testing/node-database').openNodeDatabase()),
}));
jest.mock('@/components/backup-files', () => ({
  saveToFolder: (...args: unknown[]) => mockFiles.saveToFolder(...args),
  shareFile: (...args: unknown[]) => mockFiles.shareFile(...args),
  pickFile: () => mockFiles.pickFile(),
}));

beforeEach(async () => {
  Object.values(mockFiles).forEach((mock) => mock.mockReset());
  jest.restoreAllMocks();
  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  mockLedger = openNamedLedger();
  mockLedger.account('BPI', 'bank', 50000);
  await renderRouter('./src/app', { initialUrl: '/' });
  await press('Accounts, labels and backup');
  await press(/^Backup and restore/);
});

test('a backup can be shared or saved, and cancelling says nothing', async () => {
  await press('Share a backup');
  expect(JSON.parse(mockFiles.shareFile.mock.lastCall![1]).accounts).toHaveLength(1);
  mockFiles.saveToFolder.mockResolvedValue(false);
  await press('Save a backup to a folder');
  expect(screen.queryByText(/Saved as/)).toBeNull();
  mockFiles.saveToFolder.mockResolvedValue(true);
  await press('Save a backup to a folder');
  expect(screen.getByText(/Saved as money-tracker-/)).toBeTruthy();
});

test('entries can be shared or saved as a spreadsheet', async () => {
  await press('Share a spreadsheet');
  expect(mockFiles.shareFile.mock.lastCall).toEqual([
    expect.stringMatching(/^money-tracker-entries-/), expect.stringContaining('Starting balance'), 'csv',
  ]);
  mockFiles.saveToFolder.mockResolvedValue(true);
  await press('Save a spreadsheet to a folder');
  expect(screen.getByText(/Saved as money-tracker-entries-/)).toBeTruthy();
});

test('restoring changes nothing until the owner confirms', async () => {
  const other = openNamedLedger();
  other.account('Maya', 'ewallet', 12300);
  mockFiles.pickFile.mockResolvedValue(createBackup(other.db));
  await press('Restore a backup');
  expect(jest.mocked(Alert.alert).mock.lastCall![1]).toMatch(/has 1 account and 1 entry\. It will replace the 1 account and 1 entry/);
  await answer('Cancel');
  expect(mockLedger.db.all('select name from accounts')).toEqual([{ name: 'BPI' }]);
  await answer('Replace');
  expect(screen.getByText(/Restored 1 account/)).toBeTruthy();
  await press('Back');
  await press('Back');
  expect(screen.getByRole('button', { name: /^Maya.*₱123/ })).toBeTruthy();
});

test('explains a damaged file, a reading error and a cancel', async () => {
  mockFiles.pickFile.mockResolvedValue('');
  await press('Restore a backup');
  expect(screen.getByRole('alert')).toHaveTextContent(/damaged/);
  mockFiles.pickFile.mockResolvedValue(null);
  await press('Restore a backup');
  expect(screen.queryByRole('alert')).toBeNull();
  const log = jest.spyOn(console, 'error').mockImplementation(() => {});
  mockFiles.pickFile.mockRejectedValue(new Error('no access'));
  await press('Restore a backup');
  expect(log).toHaveBeenCalled();
  expect(screen.getByRole('alert')).toHaveTextContent(/have not changed/);
  expect(Alert.alert).not.toHaveBeenCalled();
});
