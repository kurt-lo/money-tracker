import { randomUUID } from 'node:crypto';
import { beforeAll, expect, test } from 'vitest';
import { as, openDatabase, openLedger } from './database.js';

let db, ledger;
beforeAll(async () => {
  db = await openDatabase();
  ledger = await openLedger(db);
  await ledger.account('bpi', 'bank', 1000);
  await ledger.create({ id: 'x', kind: 'expense', category: 'Food', amount: 100, date: '2026-12-25', account: 'bpi', tags: [{ income: 'start:bpi', amount: 100 }] });
  await ledger.run('select public.mark_synced()');
});

const relations = ['accounts', 'categories', 'entries', 'allocations', 'sync_status',
  'account_balances', 'income_remainders', 'income_trace', 'money_summary'];

test.each(relations)('%s: owner reads, other users see nothing, signed-out requests are refused', async (name) => {
  const sql = `select * from public.${name} where owner_id = '${db.owner}'`;
  expect((await as(db.pg, db.owner, sql)).length).toBeGreaterThan(0);
  expect(await as(db.pg, db.early, sql)).toEqual([]);
  await expect(as(db.pg, null, sql)).rejects.toThrow('permission denied');
});

test.each(['accounts', 'categories', 'entries', 'allocations', 'sync_status'])(
  '%s: nobody can write directly, not even the owner', async (name) => {
    for (const user of [db.owner, null]) {
      await expect(as(db.pg, user, `delete from public.${name}`)).rejects.toThrow('permission denied');
      await expect(as(db.pg, user, `insert into public.${name} default values`)).rejects.toThrow('permission denied');
      await expect(as(db.pg, user, `update public.${name} set owner_id = owner_id`)).rejects.toThrow('permission denied');
    }
  });

test('signed-out requests cannot run any function in the public schema', async () => {
  const { rows } = await db.pg.query(`
    select p.oid::regprocedure::text as name from pg_proc p
    where p.pronamespace = 'public'::regnamespace and has_function_privilege('anon', p.oid, 'execute')`);
  expect(rows).toEqual([]);
});

test('private helpers cannot be called by the app', async () => {
  await expect(ledger.run('select private.owner()')).rejects.toThrow('permission denied');
});

test('another user cannot change or tag to the owner’s records', async () => {
  await as(db.pg, db.early, 'select public.delete_entry($1)', [ledger.id('x')]);
  expect(await ledger.count('entries')).toBe(2);
  await as(db.pg, db.early, "select public.create_account($1, 'Mine', 'cash')", [ledger.id('theirs')]);
  const [food] = await as(db.pg, db.early, "select id from public.categories where name = 'Food'");
  await expect(as(db.pg, db.early, 'select public.create_entry($1)', [{
    id: randomUUID(), kind: 'expense', amount: 1, entry_date: '2026-12-25', account_id: ledger.id('theirs'),
    category_id: food.id, allocations: [{ income_id: ledger.id('start:bpi'), amount: 1 }],
  }])).rejects.toThrow('no longer exists');
});
