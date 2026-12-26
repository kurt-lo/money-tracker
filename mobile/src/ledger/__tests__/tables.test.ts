import { randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { migrations } from '../migrations';
import { openNamedLedger } from '../testing/named-ledger';
import { openNodeDatabase } from '../testing/node-database';

const l = openNamedLedger();
l.account('bpi', 'bank');
l.account('gcash', 'ewallet');
l.account('card', 'credit_card');

// Written straight to the table, so only the database's own rules can stop these.
const insert = (fields: Record<string, string | number>) => {
  const row = { id: randomUUID(), amount: 100, entry_date: '2026-12-25', account_id: l.id('bpi'), ...fields };
  const keys = Object.keys(row);
  l.db.run(`insert into entries (${keys}) values (${keys.map(() => '?')})`, Object.values(row));
};
const { Food } = l.categories;
const salary = { kind: 'income', income_type: 'salary' };

test('starts with the four default categories', () => {
  expect(Object.keys(l.categories).sort()).toEqual(['Bills', 'Fare', 'Food', 'Other']);
});

test.each<[string, Record<string, string | number>]>([
  ['income without a type', { kind: 'income' }],
  ['income with a category', { ...salary, category_id: Food }],
  ['income stored on a credit card', { ...salary, account_id: l.id('card') }],
  ['expense without a category', { kind: 'expense' }],
  ['expense with a second account', { kind: 'expense', category_id: Food, to_account_id: l.id('gcash') }],
  ['transfer without a destination', { kind: 'transfer' }],
  ['transfer to the same account', { kind: 'transfer', to_account_id: l.id('bpi') }],
  ['transfer with a category', { kind: 'transfer', to_account_id: l.id('gcash'), category_id: Food }],
  ['starting debt on a bank account', { kind: 'starting_debt' }],
  ['unknown kind', { kind: 'gift' }],
  ['zero amount', { ...salary, amount: 0 }],
  ['negative amount', { ...salary, amount: -1 }],
  ['part of a centavo', { ...salary, amount: 1.5 }],
  ['a date that does not exist', { ...salary, entry_date: '2026-02-30' }],
  ['text that is not a date', { ...salary, entry_date: 'today' }],
  ['an account that does not exist', { ...salary, account_id: 'missing' }],
])('rejects %s', (_name, fields) => {
  expect(() => insert(fields)).toThrow();
});

test('accepts a valid entry of each kind', () => {
  insert({ ...salary, id: 'pay' });
  insert({ kind: 'expense', category_id: Food });
  insert({ kind: 'transfer', to_account_id: l.id('gcash'), id: 'move' });
  insert({ kind: 'starting_debt', account_id: l.id('card') });
  // Fees belong to transfers, and tags join an expense to an income.
  expect(() => insert({ kind: 'expense', category_id: Food, parent_id: 'pay' })).toThrow('transfer');
  expect(() => l.db.run("insert into allocations values ('move', 'pay', 1)")).toThrow('tagged');
});

describe('migrations', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ledger-'));
  afterAll(() => rmSync(dir, { recursive: true }));

  test('reopening keeps records and does not repeat a migration', () => {
    const file = join(dir, 'reopen.db');
    const before = openNodeDatabase(file);
    openNamedLedger(before).account('bpi', 'bank', 500);
    before.close();
    const after = openNodeDatabase(file);
    expect(after.all('select balance from account_balances')).toEqual([{ balance: 500 }]);
    expect(after.all('select count(*) as n from categories')).toEqual([{ n: 4 }]);
    expect(after.all('pragma user_version')).toEqual([{ user_version: migrations.length }]);
    after.close();
  });

  test('a failed migration changes nothing and can be tried again', () => {
    const file = join(dir, 'failed.db');
    openNodeDatabase(file).close();
    const bad = 'create table extra (id integer); insert into missing values (1);';
    expect(() => openNodeDatabase(file, [...migrations, bad])).toThrow();
    const db = openNodeDatabase(file, [...migrations, 'create table extra (id integer);']);
    expect(db.all('select * from extra')).toEqual([]);
    db.close();
  });

  test('refuses records from a newer version of the app', () => {
    const file = join(dir, 'newer.db');
    openNodeDatabase(file, [...migrations, 'create table extra (id integer);']).close();
    expect(() => openNodeDatabase(file)).toThrow('newer version');
  });
});
