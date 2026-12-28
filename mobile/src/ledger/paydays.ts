import { type Database, first } from './database';
import type { IncomeSource } from './queries';

export type CategoryTotal = { categoryId: string; name: string; amount: number };
/** An income with what was spent from it. `left` plus the category totals is always `amount`. */
export type Payday = IncomeSource & {
  labelId: string | null;
  amount: number;
  spent: number;
  categories: CategoryTotal[];
};
/** An expense, with the part of it that this list is about. */
export type PartExpense = {
  id: string;
  /** The transfer, when the expense is its fee. */
  parentId: string | null;
  date: string;
  note: string | null;
  categoryId: string;
  categoryName: string;
  accountName: string;
  amount: number;
  part: number;
};

/** Every income, oldest first, which is the order they are used in. */
export function listPaydays(db: Database): Payday[] {
  const totals = new Map<string, CategoryTotal[]>();
  for (const { incomeId, ...total } of db.all<CategoryTotal & { incomeId: string }>(
    `select t.income_id as incomeId, c.id as categoryId, c.name, sum(t.tagged_amount) as amount
     from income_trace t join categories c on c.id = t.category_id
     group by t.income_id, c.id order by amount desc, c.name`,
  )) {
    totals.set(incomeId, [...(totals.get(incomeId) ?? []), total]);
  }
  return db
    .all<Omit<Payday, 'categories'>>(
      `select r.income_id as id, r.entry_date as date, r.created_at as createdAt, r.income_type as type,
         e.label_id as labelId, l.name as labelName, r.note, a.name as accountName, r.amount, r.spent, r.remaining as left
       from income_remainders r join accounts a on a.id = r.account_id
       join entries e on e.id = r.income_id left join income_labels l on l.id = e.label_id
       order by r.entry_date, r.created_at, r.income_id`,
    )
    .map((p) => ({ ...p, categories: totals.get(p.id) ?? [] }));
}

const expenseColumns = `e.id, e.parent_id as parentId, e.entry_date as date, e.note,
  e.category_id as categoryId, c.name as categoryName, a.name as accountName, e.amount`;
const expenseJoins = 'join categories c on c.id = e.category_id join accounts a on a.id = e.account_id';
const newestFirst = 'order by e.entry_date desc, e.created_at desc, e.rowid desc';

/** The expenses that came from one income, newest first. */
export function listPaidFor(db: Database, incomeId: string): PartExpense[] {
  return db.all<PartExpense>(
    `select ${expenseColumns}, al.amount as part
     from allocations al join entries e on e.id = al.expense_id ${expenseJoins}
     where al.income_id = ? ${newestFirst}`,
    [incomeId],
  );
}

/** Expenses that no income covers, or only covers in part, newest first. */
export function listUntagged(db: Database): PartExpense[] {
  return db.all<PartExpense>(
    `select ${expenseColumns}, u.untagged_amount as part
     from untagged_expenses u join entries e on e.id = u.expense_id ${expenseJoins} ${newestFirst}`,
  );
}

export function untaggedTotal(db: Database): number {
  return first<{ n: number }>(db, 'select coalesce(sum(untagged_amount), 0) as n from untagged_expenses')!.n;
}

/** What several incomes add up to, such as every income with one label. */
export function addPaydays(paydays: Payday[]): Pick<Payday, 'amount' | 'spent' | 'left' | 'categories'> {
  const sum = (key: 'amount' | 'spent' | 'left') => paydays.reduce((total, p) => total + p[key], 0);
  const categories = new Map<string, CategoryTotal>();
  for (const c of paydays.flatMap((p) => p.categories)) {
    categories.set(c.categoryId, { ...c, amount: c.amount + (categories.get(c.categoryId)?.amount ?? 0) });
  }
  return {
    amount: sum('amount'), spent: sum('spent'), left: sum('left'),
    categories: [...categories.values()].sort((a, b) => b.amount - a.amount),
  };
}

export type ExpenseLabelTrace = {
  spent: number;
  untagged: number;
  /** The incomes that paid for it, newest first. */
  incomes: { payday: Payday; amount: number }[];
  expenses: PartExpense[];
};

/** What was spent with one expense label, and which incomes paid for it. */
export function traceExpenseLabel(db: Database, categoryId: string): ExpenseLabelTrace {
  const expenses = db.all<PartExpense>(
    `select ${expenseColumns}, e.amount as part from entries e ${expenseJoins}
     where e.category_id = ? ${newestFirst}`,
    [categoryId],
  );
  const incomes = listPaydays(db).reverse().flatMap((payday) => {
    const amount = payday.categories.find((c) => c.categoryId === categoryId)?.amount;
    return amount ? [{ payday, amount }] : [];
  });
  const { untagged } = first<{ untagged: number }>(
    db,
    `select coalesce(sum(u.untagged_amount), 0) as untagged
     from untagged_expenses u join entries e on e.id = u.expense_id where e.category_id = ?`,
    [categoryId],
  )!;
  return { spent: expenses.reduce((sum, e) => sum + e.amount, 0), untagged, incomes, expenses };
}
