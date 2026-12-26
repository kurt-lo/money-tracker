import type { AccountKind } from './accounts';
import { type Database, first } from './database';

export type Account = {
  id: string;
  name: string;
  kind: AccountKind;
  archived: boolean;
  /** Negative on a credit card that has debt. */
  balance: number;
};
export type Category = { id: string; name: string; isDefault: boolean; archived: boolean };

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

export function moneySummary(db: Database): { totalMoney: number; cardDebt: number } {
  return first(db, 'select total_money as totalMoney, card_debt as cardDebt from money_summary')!;
}
