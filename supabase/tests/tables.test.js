import { randomUUID } from 'node:crypto';
import { beforeAll, expect, test } from 'vitest';
import { as, openDatabase, openLedger } from './database.js';

let db, ledger;
beforeAll(async () => {
  db = await openDatabase();
  ledger = await openLedger(db);
  await ledger.account('bpi', 'bank');
  await ledger.account('gcash', 'ewallet');
  await ledger.account('card', 'credit_card');
});

test('owners get the four default categories, whenever they were created', async () => {
  for (const user of [db.owner, db.early]) {
    const rows = await as(db.pg, user, 'select name from public.categories order by name');
    expect(rows.map((r) => r.name)).toEqual(['Bills', 'Fare', 'Food', 'Other']);
  }
});

// Inserted as the database owner, so only the constraints can stop these.
const insert = (fields) => {
  const row = {
    id: randomUUID(), owner_id: db.owner, amount: 100, entry_date: '2026-12-25',
    account_id: ledger.id('bpi'), ...fields,
  };
  const keys = Object.keys(row);
  return db.pg.query(
    `insert into public.entries (${keys}) values (${keys.map((_, i) => `$${i + 1}`)})`, Object.values(row));
};
const cases = {
  'income without a type': () => ({ kind: 'income' }),
  'income with a category': () => ({ kind: 'income', income_type: 'salary', category_id: ledger.categories.Food }),
  'income stored on a credit card': () => ({ kind: 'income', income_type: 'salary', account_id: ledger.id('card') }),
  'expense without a category': () => ({ kind: 'expense' }),
  'expense with a second account': () => ({ kind: 'expense', category_id: ledger.categories.Food, to_account_id: ledger.id('gcash') }),
  'transfer without a destination': () => ({ kind: 'transfer' }),
  'transfer to the same account': () => ({ kind: 'transfer', to_account_id: ledger.id('bpi') }),
  'transfer with a category': () => ({ kind: 'transfer', to_account_id: ledger.id('gcash'), category_id: ledger.categories.Food }),
  'starting debt on a bank account': () => ({ kind: 'starting_debt' }),
  'unknown kind': () => ({ kind: 'gift' }),
  'zero amount': () => ({ kind: 'income', income_type: 'salary', amount: 0 }),
  'negative amount': () => ({ kind: 'income', income_type: 'salary', amount: -1 }),
  'another owner’s account': () => ({ kind: 'income', income_type: 'salary', owner_id: db.early }),
};
test.each(Object.keys(cases))('rejects %s', async (name) => {
  await expect(insert(cases[name]())).rejects.toThrow();
});
test('accepts a valid entry of each kind', async () => {
  await insert({ kind: 'income', income_type: 'salary' });
  await insert({ kind: 'expense', category_id: ledger.categories.Food });
  await insert({ kind: 'transfer', to_account_id: ledger.id('gcash') });
  await insert({ kind: 'starting_debt', account_id: ledger.id('card') });
});
