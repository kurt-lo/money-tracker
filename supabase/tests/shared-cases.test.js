import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, test } from 'vitest';
import { openLedger } from './database.js';

const load = (name) =>
  JSON.parse(readFileSync(new URL(`../../shared/cases/${name}.json`, import.meta.url), 'utf8'));

describe('periods', () => {
  let l;
  beforeAll(async () => { l = await openLedger(); });
  test.each(load('periods'))('$name', async (c) => {
    const [row] = await l.run('select from_date::text, to_date::text from public.period_range($1, $2)', [c.period, c.now]);
    expect(row).toEqual({ from_date: c.from, to_date: c.to });
  });
});

describe('tagging', () => {
  // The app proposes these tags. The database must accept them and reach the same remainders.
  test.each(load('tagging'))('$name', async (c) => {
    const l = await openLedger();
    await l.account('bpi', 'bank');
    for (const i of c.incomes) await l.create({ id: i.id, kind: 'income', type: 'salary', amount: i.left, date: i.date, account: 'bpi' });
    await l.create({ id: 'e', kind: 'expense', category: 'Food', amount: c.amount, date: '2026-12-25', account: 'bpi', tags: c.tags });
    expect(await l.left()).toEqual(c.left);
    expect((await l.totals()).untagged).toBe(c.untagged);
  });
});

describe('ledger', () => {
  test.each(load('ledger'))('$name', async (c) => {
    const l = await openLedger();
    for (const a of c.accounts) await l.account(a.id, a.kind, a.start);
    for (const e of c.entries) await l.create(e);
    const { balances, left, ...totals } = c.expected;
    expect(await l.balances()).toEqual(balances);
    expect(await l.left()).toEqual(left);
    const actual = await l.totals();
    expect(actual).toMatchObject(totals);
    // The rule in design.md: money you have equals income you have not used, less the gaps.
    expect(actual.totalMoney - actual.cardDebt).toBe(actual.unspent - actual.untagged - actual.startingDebt);
  });
});
