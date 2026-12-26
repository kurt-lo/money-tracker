import { type Database, first, transaction, type Value } from './database';
import { monthAndDay } from './dates';
import { fail } from './errors';
import { formatPesos } from './money';

export type Tag = { incomeId: string; amount: number };
export type Fee = { id: string; amount: number; tags?: Tag[] };
export type IncomeType = 'salary' | 'bonus' | 'extra';

type Common = { id: string; amount: number; date: string; note?: string | null };
export type EntryInput = Common &
  (
    /** An own label takes the place of the type. */
    | { kind: 'income'; accountId: string; incomeType: IncomeType; labelId?: string | null }
    | { kind: 'expense'; accountId: string; categoryId: string; tags?: Tag[] }
    | { kind: 'transfer'; accountId: string; toAccountId: string; fee?: Fee | null }
  );
/** An account's starting balance or debt. Only its amount, date and note can change. */
export type StartingInput = Common & { kind: 'starting' };

type EntryRow = {
  id: string;
  kind: 'income' | 'expense' | 'transfer' | 'starting_debt';
  account_id: string;
  to_account_id: string | null;
  category_id: string | null;
  income_type: IncomeType | 'starting_balance' | null;
  label_id: string | null;
  parent_id: string | null;
};

const maxAmount = 100_000_000_000_000;

export function checkAmount(amount: number): void {
  if (!Number.isSafeInteger(amount) || amount <= 0) fail('Enter an amount greater than zero.');
  if (amount > maxAmount) fail('That amount is too large.');
}

/** Checks what the owner typed and returns the note as it should be stored. */
function checkCommon(input: Common): string | null {
  checkAmount(input.amount);
  const note = input.note?.trim() || null;
  if (note && note.length > 500) fail('Keep the note to 500 characters or fewer.');
  return note;
}

const columns = (input: EntryInput) => ({
  accountId: input.accountId,
  toAccountId: input.kind === 'transfer' ? input.toAccountId : null,
  categoryId: input.kind === 'expense' ? input.categoryId : null,
  incomeType: input.kind !== 'income' ? null : input.labelId ? 'extra' : input.incomeType,
  labelId: (input.kind === 'income' && input.labelId) || null,
});

/** Checks the accounts and label. An old entry may keep one that was archived later. */
function checkChoices(db: Database, input: EntryInput, old?: EntryRow): void {
  const { accountId, toAccountId, categoryId, incomeType, labelId } = columns(input);
  const kept = [old?.account_id, old?.to_account_id, old?.category_id, old?.label_id];
  const check = (table: 'accounts' | 'categories' | 'income_labels', word: string, id: string) => {
    const row = first<{ archived_at: string | null }>(
      db, `select archived_at from ${table} where id = ?`, [id]);
    if (!row) fail(`Choose ${word === 'account' ? 'an' : 'a'} ${word}.`);
    if (row.archived_at && !kept.includes(id)) fail(`That ${word} is archived.`);
  };
  check('accounts', 'account', accountId);
  if (toAccountId !== null) {
    check('accounts', 'account', toAccountId);
    if (toAccountId === accountId) fail('Choose two different accounts.');
  }
  if (categoryId !== null) check('categories', 'label', categoryId);
  if (labelId !== null) check('income_labels', 'label', labelId);
  if (input.kind === 'income') {
    // The type "starting balance" is only set when an account is created.
    if (!['salary', 'bonus', 'extra'].includes(incomeType!)) fail('Choose a label.');
    const account = first<{ kind: string }>(db, 'select kind from accounts where id = ?', [accountId]);
    if (account?.kind === 'credit_card') {
      fail('Income must be stored in a bank, e-wallet or cash account.');
    }
  }
}

/** Replaces the tags of one expense. */
function setTags(db: Database, expenseId: string, expenseAmount: number, tags: Tag[] = []): void {
  db.run('delete from allocations where expense_id = ?', [expenseId]);
  if (tags.reduce((sum, tag) => sum + tag.amount, 0) > expenseAmount) {
    fail('The tagged amounts are more than the expense.');
  }
  for (const tag of tags) {
    checkAmount(tag.amount);
    const income = first<{ entry_date: string; remaining: number }>(
      db, 'select entry_date, remaining from income_remainders where income_id = ?', [tag.incomeId]);
    if (!income) fail('The income for this expense no longer exists.');
    if (tag.amount > income.remaining) {
      fail(`The income from ${monthAndDay(income.entry_date)} has only ${formatPesos(income.remaining)} left.`);
    }
    db.run('insert into allocations (expense_id, income_id, amount) values (?, ?, ?)', [
      expenseId, tag.incomeId, tag.amount,
    ]);
  }
}

/** Adds, changes or removes the fee that belongs to a transfer. */
function setFee(db: Database, transferId: string, date: string, accountId: string, fee?: Fee | null) {
  if (!fee) {
    db.run('delete from entries where parent_id = ?', [transferId]);
    return;
  }
  checkAmount(fee.amount);
  const old = first<{ id: string }>(db, 'select id from entries where parent_id = ?', [transferId]);
  if (old) {
    db.run('update entries set amount = ?, entry_date = ?, account_id = ? where id = ?', [
      fee.amount, date, accountId, old.id,
    ]);
  } else {
    db.run(
      `insert into entries (id, kind, amount, entry_date, note, account_id, category_id, parent_id)
       select ?, 'expense', ?, ?, 'Transfer fee', ?, id, ?
       from categories where is_default = 1 and name = 'Other'`,
      [fee.id, fee.amount, date, accountId, transferId],
    );
  }
  setTags(db, old?.id ?? fee.id, fee.amount, fee.tags);
}

function setDetails(db: Database, input: EntryInput): void {
  if (input.kind === 'expense') setTags(db, input.id, input.amount, input.tags);
  if (input.kind === 'transfer') setFee(db, input.id, input.date, input.accountId, input.fee);
}

/** An archived account must stay at zero, whatever happens to its old entries. */
function checkArchivedAccounts(db: Database): void {
  const account = first<{ name: string }>(
    db, 'select name from account_balances where archived_at is not null and balance <> 0');
  if (account) fail(`${account.name} is archived, so its balance must stay at zero.`);
}

/** Saves a new entry. Returns 'exists' and changes nothing if its ID was already saved. */
export function createEntry(db: Database, input: EntryInput): 'created' | 'exists' {
  return transaction(db, () => {
    if (first(db, 'select 1 from entries where id = ?', [input.id])) return 'exists';
    const note = checkCommon(input);
    checkChoices(db, input);
    const c = columns(input);
    db.run(
      `insert into entries
         (id, kind, amount, entry_date, note, account_id, to_account_id, category_id, income_type,
          label_id)
       values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [input.id, input.kind, input.amount, input.date, note,
        c.accountId, c.toAccountId, c.categoryId, c.incomeType, c.labelId],
    );
    setDetails(db, input);
    return 'created';
  });
}

/** Replaces the details of an existing entry. Its kind never changes. */
export function updateEntry(db: Database, input: EntryInput | StartingInput): void {
  transaction(db, () => {
    const old = first<EntryRow>(db, 'select * from entries where id = ?', [input.id]);
    if (!old) fail('This entry no longer exists.');
    if (old.parent_id) fail('Change this fee by editing its transfer.');
    const starting = old.kind === 'starting_debt' || old.income_type === 'starting_balance';
    if (starting ? input.kind !== 'starting' : input.kind !== old.kind) {
      fail('The kind of an entry cannot change.');
    }
    const note = checkCommon(input);

    if (old.kind === 'income') {
      const { spent } = first<{ spent: number }>(
        db, 'select spent from income_remainders where income_id = ?', [old.id])!;
      if (input.amount < spent) fail(`${formatPesos(spent)} of this income is already used.`);
    }

    const base: Value[] = [input.amount, input.date, note];
    if (input.kind === 'starting') {
      db.run('update entries set amount = ?, entry_date = ?, note = ? where id = ?', [...base, old.id]);
    } else {
      checkChoices(db, input, old);
      const c = columns(input);
      db.run(
        `update entries set amount = ?, entry_date = ?, note = ?,
           account_id = ?, to_account_id = ?, category_id = ?, income_type = ?, label_id = ?
         where id = ?`,
        [...base, c.accountId, c.toAccountId, c.categoryId, c.incomeType, c.labelId, old.id],
      );
      setDetails(db, input);
    }
    checkArchivedAccounts(db);
  });
}

/** Deletes an entry. Expenses tagged to a deleted income stay, untagged. */
export function deleteEntry(db: Database, id: string): void {
  transaction(db, () => {
    const old = first<EntryRow>(db, 'select * from entries where id = ?', [id]);
    if (old?.parent_id) fail('Remove this fee by editing its transfer.');
    db.run('delete from entries where id = ?', [id]);
    checkArchivedAccounts(db);
  });
}
