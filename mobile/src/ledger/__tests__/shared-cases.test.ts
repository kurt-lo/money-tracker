import ledgerCases from '../../../../shared/cases/ledger.json';
import periodCases from '../../../../shared/cases/periods.json';
import taggingCases from '../../../../shared/cases/tagging.json';
import { type PeriodName, periodRange } from '../dates';
import { proposeTags } from '../tagging';
import { type NamedEntry, openNamedLedger } from '../testing/named-ledger';

describe('periods', () => {
  test.each(periodCases)('$name', (c) => {
    expect(periodRange(c.period as PeriodName, new Date(c.now))).toEqual({ from: c.from, to: c.to });
  });
});

describe('tagging', () => {
  test.each(taggingCases)('$name', (c) => {
    const sources = c.incomes.map((i) => ({ ...i, createdAt: '' }));
    const proposal = proposeTags(sources, c.amount, c.selected);
    expect(proposal).toEqual({
      tags: c.tags.map((t) => ({ incomeId: t.income, amount: t.amount })),
      untagged: c.untagged,
    });

    // The ledger must accept what the app proposes and reach the same remainders.
    const l = openNamedLedger();
    l.account('bpi', 'bank');
    for (const i of c.incomes) {
      l.create({ id: i.id, kind: 'income', type: 'salary', amount: i.left, date: i.date, account: 'bpi' });
    }
    l.create({
      id: 'e', kind: 'expense', category: 'Food', amount: c.amount, date: '2026-12-25', account: 'bpi', tags: c.tags,
    });
    expect(l.left()).toEqual(c.left);
    expect(l.totals().untagged).toBe(c.untagged);
  });
});

describe('ledger', () => {
  test.each(ledgerCases)('$name', (c) => {
    const l = openNamedLedger();
    for (const a of c.accounts) l.account(a.id, a.kind, a.start);
    for (const e of c.entries) l.create(e as NamedEntry);
    const { balances, left, ...totals } = c.expected;
    expect(l.balances()).toEqual(balances);
    expect(l.left()).toEqual(left);
    const actual = l.totals();
    expect(actual).toMatchObject(totals);
    // The rule in design.md: money you have equals income you have not used, less the gaps.
    expect(actual.totalMoney - actual.cardDebt).toBe(actual.unspent - actual.untagged - actual.startingDebt);
  });
});
