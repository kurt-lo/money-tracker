import { beforeEach, expect, test } from 'vitest';
import { openLedger } from './database.js';

let l;
const expense = (id, amount, tags, more = {}) =>
  ({ id, kind: 'expense', category: 'Food', amount, date: '2026-12-25', account: 'bpi', tags, ...more });
const income = (id, amount, date = '2026-11-01') =>
  ({ id, kind: 'income', type: 'salary', amount, date, account: 'bpi' });

beforeEach(async () => {
  l = await openLedger();
  await l.account('bpi', 'bank');
  await l.account('gcash', 'ewallet');
  await l.create(income('nov1', 15000));
});

test('sending the same entry again keeps one copy', async () => {
  const e = expense('a', 500, [{ income: 'nov1', amount: 500 }]);
  expect(await l.create(e)).toBe('created');
  expect(await l.create(e)).toBe('exists');
  expect(await l.count('entries')).toBe(2);
  expect(await l.left()).toEqual({ nov1: 14500 });

  const t = { id: 't', kind: 'transfer', amount: 1000, date: '2026-12-25', account: 'bpi', to: 'gcash', fee: { id: 'f', amount: 15, tags: [{ income: 'nov1', amount: 15 }] } };
  expect(await l.create(t)).toBe('created');
  expect(await l.create(t)).toBe('exists');
  expect(await l.balances()).toEqual({ bpi: 13485, gcash: 1000 });
  expect((await l.totals()).spent).toBe(515);
});

test('a failed save leaves nothing behind', async () => {
  const before = await l.count('entries');
  await expect(l.create(expense('a', 20000, [{ income: 'nov1', amount: 20000 }]))).rejects.toThrow('has only ₱150.00 left');
  await expect(l.create(expense('b', 100, [{ income: 'missing', amount: 100 }]))).rejects.toThrow('no longer exists');
  await expect(l.create(expense('c', 100, [{ income: 'nov1', amount: 200 }]))).rejects.toThrow('more than the expense');
  await expect(l.create({ id: 't', kind: 'transfer', amount: 1000, date: '2026-12-25', account: 'bpi', to: 'gcash', fee: { id: 'f', amount: 20000, tags: [{ income: 'nov1', amount: 20000 }] } })).rejects.toThrow('left');
  expect(await l.count('entries')).toBe(before);
  expect(await l.count('allocations')).toBe(0);
});

test('an expense can be saved untagged and tagged later', async () => {
  await l.create(expense('a', 100, []));
  expect((await l.totals()).untagged).toBe(100);
  await l.update(expense('a', 100, [{ income: 'nov1', amount: 100 }]));
  expect((await l.totals()).untagged).toBe(0);
});

test('correcting an amount updates the balance, spending and income', async () => {
  await l.create(expense('a', 250, [{ income: 'nov1', amount: 250 }]));
  await l.update(expense('a', 200, [{ income: 'nov1', amount: 200 }]));
  expect(await l.balances()).toEqual({ bpi: 14800, gcash: 0 });
  expect(await l.left()).toEqual({ nov1: 14800 });
  expect((await l.totals()).spent).toBe(200);
});

test('an income cannot drop below what is already used', async () => {
  await l.create(expense('a', 13800, [{ income: 'nov1', amount: 13800 }]));
  await expect(l.update(income('nov1', 10000))).rejects.toThrow('₱138.00 of this income is already used');
  await l.update(income('nov1', 13800));
  expect(await l.left()).toEqual({ nov1: 0 });
});

test('deleting an income keeps its expenses, untagged', async () => {
  await l.create(expense('a', 300, [{ income: 'nov1', amount: 300 }]));
  await l.remove('nov1');
  expect(await l.count('entries')).toBe(1);
  expect((await l.totals()).untagged).toBe(300);
});

test('a transfer fee changes and disappears with its transfer', async () => {
  const t = (fee) => ({ id: 't', kind: 'transfer', amount: 1000, date: '2026-12-25', account: 'bpi', to: 'gcash', fee });
  await l.create(t({ id: 'f', amount: 15 }));
  await expect(l.remove('f')).rejects.toThrow('editing its transfer');
  await l.update(t({ id: 'f', amount: 25 }));
  expect((await l.totals()).spent).toBe(25);
  await l.update(t());
  expect((await l.totals()).spent).toBe(0);
  await l.update(t({ id: 'f2', amount: 10 }));
  await l.remove('t');
  expect(await l.balances()).toEqual({ bpi: 15000, gcash: 0 });
});

test('accounts archive only at zero and then stay at zero', async () => {
  const archive = (name) => l.run('select public.archive_account($1)', [l.id(name)]);
  await expect(archive('bpi')).rejects.toThrow('must be zero');
  await l.create(expense('a', 15000, [{ income: 'nov1', amount: 15000 }]));
  await archive('bpi');
  expect(await l.count('entries')).toBe(2);
  await expect(l.create(expense('b', 100, []))).rejects.toThrow('archived');
  await expect(l.remove('a')).rejects.toThrow('must stay at zero');
});

test('own categories can be archived and stay on old expenses; default ones cannot', async () => {
  await l.run('select public.create_category($1, $2)', [l.id('health'), 'Health']);
  l.categories.Health = l.id('health');
  await l.create(expense('a', 100, [], { category: 'Health' }));
  await l.run('select public.archive_category($1)', [l.id('health')]);
  const [row] = await l.run('select category_id from public.entries where id = $1', [l.id('a')]);
  expect(row.category_id).toBe(l.id('health'));
  await expect(l.create(expense('b', 100, [], { category: 'Health' }))).rejects.toThrow('archived');
  await expect(l.run('select public.archive_category($1)', [l.categories.Other])).rejects.toThrow('you added');
  await expect(l.run('select public.create_category($1, $2)', [l.id('dup'), ' food '])).rejects.toThrow('already have');
});
