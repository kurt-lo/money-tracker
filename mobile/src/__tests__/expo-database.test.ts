import { openDatabaseSync } from 'expo-sqlite';

import { prepareDatabase } from '@/ledger/database';
import { openPhoneDatabase } from '@/ledger/expo-database';

jest.mock('expo-sqlite', () => ({ openDatabaseSync: jest.fn(() => ({ closeSync: jest.fn() })) }));
jest.mock('@/ledger/database', () => ({ prepareDatabase: jest.fn() }));

beforeEach(() => jest.clearAllMocks());

test('returning to the app uses the records that are already open', () => {
  const first = openPhoneDatabase('money.db');
  expect(openPhoneDatabase('money.db')).toBe(first);
  expect(openDatabaseSync).toHaveBeenCalledTimes(1);
});

test('records that failed to open can be opened again', () => {
  jest.mocked(prepareDatabase).mockImplementationOnce(() => {
    throw new Error('busy');
  });
  expect(() => openPhoneDatabase('other.db')).toThrow('busy');
  expect(openPhoneDatabase('other.db')).toBeTruthy();
  expect(openDatabaseSync).toHaveBeenCalledTimes(2);
});
