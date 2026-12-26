import { randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import old from './fixtures/backup-1.json';
import { comparable } from '../names';
import { migrations } from '../migrations';
import { openNamedLedger } from '../testing/named-ledger';
import { openNodeDatabase } from '../testing/node-database';

const l = openNamedLedger();
l.account('bpi', 'bank');
l.account('gcash', 'ewallet');
l.account('card', 'credit_card');
l.incomeLabel('Gift');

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
  ['an expense with an income label', { kind: 'expense', category_id: Food, label_id: l.id('label:Gift') }],
  ['a salary with an own label', { ...salary, label_id: l.id('label:Gift') }],
  ['a label that does not exist', { kind: 'income', income_type: 'extra', label_id: 'missing' }],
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
  insert({ kind: 'income', income_type: 'extra', label_id: l.id('label:Gift') });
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

  test('records from version 1.0.0 are unchanged by the update', () => {
    const file = join(dir, 'version-1.db');
    const before = openNodeDatabase(file, migrations.slice(0, 2));
    before.run('delete from categories');
    for (const table of ['accounts', 'categories', 'entries', 'allocations'] as const) {
      const rows: Record<string, string | number | null>[] = old.backup[table];
      const ordered = [...rows.filter((r) => !r.parent_id), ...rows.filter((r) => r.parent_id)];
      for (const row of ordered) {
        const full = 'name' in row ? { ...row, name_key: comparable(String(row.name)) } : row;
        const keys = Object.keys(full);
        before.run(`insert into ${table} (${keys}) values (${keys.map(() => '?')})`, Object.values(full));
      }
    }
    const read = (db: typeof before) =>
      [...Object.keys(old.expected), 'accounts', 'categories', 'allocations'].map((t) => db.all(`select * from ${t}`));
    const entries = before.all<object>('select * from entries');
    const saved = read(before);
    before.close();
    const after = openNodeDatabase(file);
    expect(entries).toHaveLength(11);
    expect(after.all('select * from entries')).toEqual(entries.map((e) => ({ ...e, label_id: null })));
    expect(read(after)).toEqual(saved);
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
