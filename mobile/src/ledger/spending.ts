import type { Database } from './database';
import type { DateRange } from './dates';

export type Spending = { categoryId: string; accountId: string; amount: number };

/** Spending by category and account between two dates, both included. */
export function spendingBetween(db: Database, { from, to }: DateRange): Spending[] {
  return db.all<Spending>(
    `select category_id as categoryId, account_id as accountId, sum(amount) as amount
     from entries where kind = 'expense' and entry_date between ? and ?
     group by category_id, account_id`,
    [from, to],
  );
}
