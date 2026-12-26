import type { AccountKind } from './accounts';
import { type Database, first } from './database';
import type { DateRange } from './dates';
import type { EntryInput, IncomeType, StartingInput, Tag } from './entries';
import { comparable, incomeLabel } from './names';
import type { Source } from './tagging';

export type Account = {
  id: string;
  name: string;
  kind: AccountKind;
  archived: boolean;
  /** Negative on a credit card that has debt. */
  balance: number;
};
export type Category = { id: string; name: string; isDefault: boolean; archived: boolean };

/** A label the owner made for income. */
export type IncomeLabel = { id: string; name: string; archived: boolean };

type Flags<T> = Omit<T, 'archived' | 'isDefault'> & { archived: number; isDefault: number };

export function listAccounts(db: Database): Account[] {
  return db
    .all<Flags<Account>>(
      `select account_id as id, name, kind, archived_at is not null as archived, balance
       from account_balances order by created_at, account_id`,
    )
    .map((a) => ({ ...a, archived: a.archived === 1 }));
}

export function listCategories(db: Database): Category[] {
  return db
    .all<Flags<Category>>(
      `select id, name, is_default as isDefault, archived_at is not null as archived
       from categories order by is_default desc, created_at, id`,
    )
    .map((c) => ({ ...c, isDefault: c.isDefault === 1, archived: c.archived === 1 }));
}

export function listIncomeLabels(db: Database): IncomeLabel[] {
  return db
    .all<Omit<IncomeLabel, 'archived'> & { archived: number }>(
      'select id, name, archived_at is not null as archived from income_labels order by created_at, id',
    )
    .map((l) => ({ ...l, archived: l.archived === 1 }));
}

export function moneySummary(db: Database): { totalMoney: number; cardDebt: number } {
  return first(db, 'select total_money as totalMoney, card_debt as cardDebt from money_summary')!;
}

export type IncomeSource = Source & {
  type: IncomeType | 'starting_balance';
  labelName: string | null;
  note: string | null;
  accountName: string;
};

/** Incomes with money left, oldest first. Money used by the expense being edited counts as left. */
export function listSources(db: Database, editedExpenseId: string | null = null): IncomeSource[] {
  return db.all<IncomeSource>(
    `select * from (
       select r.income_id as id, r.entry_date as date, r.created_at as createdAt,
         r.income_type as type, l.name as labelName, r.note, a.name as accountName,
         r.remaining + coalesce((
           select amount from allocations where income_id = r.income_id and expense_id = ?
         ), 0) as left
       from income_remainders r join accounts a on a.id = r.account_id
       join entries e on e.id = r.income_id left join income_labels l on l.id = e.label_id
     ) where left > 0 order by date, createdAt, id`,
    [editedExpenseId],
  );
}

/** The account of the newest entry, to preselect in the next one. */
export function lastUsedAccountId(db: Database): string | null {
  const row = first<{ id: string }>(
    db,
    `select e.account_id as id from entries e join accounts a on a.id = e.account_id
     where a.archived_at is null order by e.created_at desc, e.rowid desc limit 1`,
  );
  return row?.id ?? null;
}

type StoredEntry = {
  id: string;
  kind: 'income' | 'expense' | 'transfer' | 'starting_debt';
  amount: number;
  date: string;
  note: string | null;
  accountId: string;
  toAccountId: string | null;
  categoryId: string | null;
  incomeType: IncomeType | 'starting_balance' | null;
  labelId: string | null;
};

const listTags = (db: Database, expenseId: string) =>
  db.all<Tag>(
    `select al.income_id as incomeId, al.amount from allocations al
     join entries i on i.id = al.income_id
     where al.expense_id = ? order by al.rowid`,
    [expenseId],
  );

/** An entry in the form it is saved in, ready to edit. */
export function getEntry(db: Database, id: string): EntryInput | StartingInput | null {
  const e = first<StoredEntry>(
    db,
    `select id, kind, amount, entry_date as date, note, account_id as accountId,
       to_account_id as toAccountId, category_id as categoryId, income_type as incomeType, label_id as labelId
     from entries where id = ?`,
    [id],
  );
  if (!e) return null;
  const { amount, date, note, accountId } = e;
  const common = { id, amount, date, note };
  if (e.kind === 'starting_debt' || e.incomeType === 'starting_balance') return { ...common, kind: 'starting' };
  if (e.kind === 'income') return { ...common, kind: 'income', accountId, incomeType: e.incomeType as IncomeType, labelId: e.labelId };
  if (e.kind === 'expense') {
    return { ...common, kind: 'expense', accountId, categoryId: e.categoryId!, tags: listTags(db, id) };
  }
  const fee = first<{ id: string; amount: number }>(
    db, 'select id, amount from entries where parent_id = ?', [id]);
  return {
    ...common, kind: 'transfer', accountId, toAccountId: e.toAccountId!,
    fee: fee ? { ...fee, tags: listTags(db, fee.id) } : null,
  };
}

export type HistoryEntry = StoredEntry & {
  labelName: string | null;
  parentId: string | null;
  accountName: string;
  toAccountName: string | null;
  categoryName: string | null;
  /** The incomes an expense came from. */
  sources: (Pick<IncomeSource, 'type' | 'labelName' | 'date' | 'note' | 'accountName'> & { amount: number })[];
};
export type HistoryDay = { date: string; spent: number; entries: HistoryEntry[] };


/** Narrows History and its totals. An account matches either side of a transfer. */
export type HistoryFilter = {
  range?: DateRange;
  accountId?: string;
  categoryId?: string;
  search?: string;
};

const searching = (filter: HistoryFilter) => !!filter.search?.trim();

/** The part of a filter that SQLite can do. Search is done by `matches`, because of letters such as "Ñ". */
function where({ range, accountId, categoryId }: HistoryFilter): { sql: string; params: string[] } {
  const sql = ['1 = 1'];
  const params: string[] = [];
  const add = (condition: string, ...values: string[]) => {
    sql.push(condition);
    params.push(...values);
  };
  if (range) add('e.entry_date between ? and ?', range.from, range.to);
  if (accountId) add('? in (e.account_id, e.to_account_id)', accountId);
  if (categoryId) add('e.category_id = ?', categoryId);
  return { sql: sql.join(' and '), params };
}

/** Whether every searched word is in the note, label or account names. */
function matches(e: Omit<HistoryEntry, 'sources'>, search: string): boolean {
  const label = e.incomeType ? incomeLabel({ type: e.incomeType, labelName: e.labelName })
    : e.kind === 'expense' ? null : e.kind.replace('_', ' ');
  const text = comparable(
    [e.note, e.categoryName, label, e.accountName, e.toAccountName].filter(Boolean).join('\n'),
  );
  return comparable(search).split(/\s+/).every((word) => text.includes(word));
}

/** At least `limit` of the newest matching entries, in whole days. */
export function listHistory(
  db: Database, limit: number, filter: HistoryFilter = {},
): { days: HistoryDay[]; more: boolean } {
  const { sql, params } = where(filter);
  // Unless searching or loading everything, SQLite finds the last day to load, so a long history stays quick.
  const cutoff = searching(filter) || limit === Infinity ? '' : first<{ date: string }>(
    db, `select e.entry_date as date from entries e where ${sql} order by e.entry_date desc limit 1 offset ?`,
    [...params, limit - 1])?.date ?? '';
  const entries = db.all<Omit<HistoryEntry, 'sources'>>(
    `select e.id, e.kind, e.amount, e.entry_date as date, e.note, e.account_id as accountId,
       e.to_account_id as toAccountId, e.category_id as categoryId, e.income_type as incomeType,
       e.label_id as labelId, l.name as labelName, e.parent_id as parentId,
       a.name as accountName, t.name as toAccountName, c.name as categoryName
     from entries e
     join accounts a on a.id = e.account_id
     left join accounts t on t.id = e.to_account_id
     left join categories c on c.id = e.category_id
     left join income_labels l on l.id = e.label_id
     where ${sql} and e.entry_date >= ?
     order by e.entry_date desc, e.created_at desc, e.rowid desc`,
    [...params, cutoff],
  ).filter((e) => !searching(filter) || matches(e, filter.search!));
  const shown = entries.filter((e) => e.date >= (entries[limit - 1]?.date ?? ''));

  const sources = new Map<string, HistoryEntry['sources']>();
  for (const { expenseId, ...source } of db.all<HistoryEntry['sources'][0] & { expenseId: string }>(
    `select al.expense_id as expenseId, i.income_type as type, l.name as labelName, i.entry_date as date,
       i.note, a.name as accountName, al.amount
     from allocations al
     join entries i on i.id = al.income_id
     join accounts a on a.id = i.account_id
     left join income_labels l on l.id = i.label_id
     join entries e on e.id = al.expense_id
     where e.entry_date >= ? order by al.rowid`,
    [shown.at(-1)?.date ?? '9999'],
  )) {
    sources.set(expenseId, [...(sources.get(expenseId) ?? []), source]);
  }

  const days: HistoryDay[] = [];
  for (const e of shown) {
    if (days.at(-1)?.date !== e.date) days.push({ date: e.date, spent: 0, entries: [] });
    const day = days.at(-1)!;
    day.entries.push({ ...e, sources: sources.get(e.id) ?? [] });
    if (e.kind === 'expense') day.spent += e.amount;
  }
  const more = shown.length < entries.length || first(
    db, `select 1 from entries e where ${sql} and e.entry_date < ? limit 1`, [...params, cutoff]) !== undefined;
  return { days, more };
}

export type Spending = { categoryId: string; accountId: string; amount: number };

/** Spending by category and account, over the same entries that History lists. */
export function spendingIn(db: Database, filter: HistoryFilter): Spending[] {
  if (searching(filter)) {
    return listHistory(db, Infinity, filter).days
      .flatMap((day) => day.entries)
      .filter((e) => e.kind === 'expense')
      .map((e) => ({ categoryId: e.categoryId!, accountId: e.accountId, amount: e.amount }));
  }
  const { sql, params } = where(filter);
  return db.all<Spending>(
    `select e.category_id as categoryId, e.account_id as accountId, sum(e.amount) as amount
     from entries e where e.kind = 'expense' and ${sql} group by e.category_id, e.account_id`,
    params,
  );
}

/** Adds spending up by category or by account, largest first. */
export function totalsBy(spending: Spending[], key: 'categoryId' | 'accountId'): { id: string; amount: number }[] {
  const totals = new Map<string, number>();
  for (const s of spending) totals.set(s[key], (totals.get(s[key]) ?? 0) + s.amount);
  return [...totals].map(([id, amount]) => ({ id, amount })).sort((a, b) => b.amount - a.amount);
}
