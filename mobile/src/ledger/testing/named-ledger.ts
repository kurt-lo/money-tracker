import { randomUUID } from 'node:crypto';

import { archiveAccount, type AccountKind, createAccount } from '../accounts';
import type { Database } from '../database';
import { createEntry, deleteEntry, type EntryInput, updateEntry } from '../entries';
import { archiveLabel, createLabel } from '../labels';
import { spendingIn } from '../queries';
import { openNodeDatabase } from './node-database';

type NamedTag = { income: string; amount: number };
/** An entry as written in shared/cases, with readable names instead of IDs. */
export type NamedEntry = {
  id: string;
  kind: string;
  amount: number;
  date: string;
  account: string;
  to?: string;
  type?: string;
  category?: string;
  note?: string;
  tags?: NamedTag[];
  fee?: { id: string; amount: number; tags?: NamedTag[] };
};

export function openNamedLedger(db: Database = openNodeDatabase()) {
  const ids: Record<string, string> = {};
  const id = (name: string) => (ids[name] ??= randomUUID());
  const nameOf = (uuid: string) => Object.keys(ids).find((name) => ids[name] === uuid)!;
  const categories = Object.fromEntries(
    db.all<{ id: string; name: string }>('select id, name from categories').map((c) => [c.name, c.id]),
  );
  const tags = (list?: NamedTag[]) => list?.map((t) => ({ incomeId: id(t.income), amount: t.amount }));
  const input = (e: NamedEntry) =>
    ({
      id: id(e.id), kind: e.kind, amount: e.amount, date: e.date, note: e.note,
      accountId: id(e.account), toAccountId: e.to && id(e.to),
      categoryId: e.category && categories[e.category], incomeType: e.type, labelId: e.type && ids[`label:${e.type}`], tags: tags(e.tags),
      fee: e.fee && { id: id(e.fee.id), amount: e.fee.amount, tags: tags(e.fee.tags) },
    }) as EntryInput;
  const sum = (sql: string) => db.all<{ n: number }>(`select coalesce(sum(x), 0) as n from (${sql})`)[0].n;
  const pick = (sql: string) =>
    Object.fromEntries(db.all<{ id: string; n: number }>(sql).map((r) => [nameOf(r.id), r.n]));

  return {
    db, id, categories,
    account: (name: string, kind: string, start = 0) =>
      createAccount(db, {
        id: id(name), name, kind: kind as AccountKind,
        start: start ? { entryId: id(`start:${name}`), amount: start, date: '2026-10-01' } : undefined,
      }),
    archiveAccount: (name: string) => archiveAccount(db, id(name)),
    category(name: string) {
      createLabel(db, 'expense', id(name), name);
      categories[name] = id(name);
    },
    archiveCategory: (name: string) => archiveLabel(db, 'expense', categories[name]),
    /** An income label. An entry uses it by having its name as the type. */
    incomeLabel: (name: string) => createLabel(db, 'income', id(`label:${name}`), name),
    archiveIncomeLabel: (name: string) => archiveLabel(db, 'income', id(`label:${name}`)),
    create: (e: NamedEntry) => createEntry(db, input(e)),
    update: (e: NamedEntry) => updateEntry(db, input(e)),
    remove: (name: string) => deleteEntry(db, id(name)),
    balances: () => pick('select account_id as id, balance as n from account_balances'),
    left: () => pick('select income_id as id, remaining as n from income_remainders'),
    count: (table: 'entries' | 'allocations') => sum(`select 1 as x from ${table}`),
    totals() {
      const [money] = db.all<{ total_money: number; card_debt: number }>('select * from money_summary');
      const spending = spendingIn(db, {});
      return {
        totalMoney: money.total_money,
        cardDebt: money.card_debt,
        unspent: sum('select remaining as x from income_remainders'),
        untagged: sum('select untagged_amount as x from untagged_expenses'),
        spent: spending.reduce((total, s) => total + s.amount, 0),
        startingDebt: sum("select amount as x from entries where kind = 'starting_debt'"),
      };
    },
  };
}
