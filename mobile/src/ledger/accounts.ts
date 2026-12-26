import { type Database, first, transaction } from './database';
import { checkAmount } from './entries';
import { fail } from './errors';
import { builtInIncomeLabels, comparable } from './names';

export type AccountKind = 'bank' | 'ewallet' | 'cash' | 'credit_card';
export type NewAccount = {
  id: string;
  name: string;
  kind: AccountKind;
  /** Money held, or for a credit card, money already owed. */
  start?: { entryId: string; amount: number; date: string };
};

/** Checks a name and returns it trimmed. The account or label being renamed is left out. */
export function checkName(
  db: Database, table: 'accounts' | 'categories' | 'income_labels', id: string, input: string,
): string {
  const [word, limit] = table === 'accounts' ? ['account', 60] : ['label', 40];
  const name = input.trim();
  if (!name) fail('Enter a name.');
  if (name.length > Number(limit)) fail(`Keep the name to ${limit} characters or fewer.`);
  const taken = first(
    db, `select 1 from ${table} where name_key = ? and id <> ? and archived_at is null`,
    [comparable(name), id]);
  const builtIn = table === 'income_labels' &&
    Object.values(builtInIncomeLabels).some((label) => comparable(label) === comparable(name));
  if (taken || builtIn) fail(`You already have ${word === 'account' ? 'an' : 'a'} ${word} with that name.`);
  return name;
}

/** Saves an account with its starting balance. Does nothing if its ID was already saved. */
export function createAccount(db: Database, input: NewAccount): void {
  transaction(db, () => {
    if (first(db, 'select 1 from accounts where id = ?', [input.id])) return;
    const name = checkName(db, 'accounts', input.id, input.name);
    db.run('insert into accounts (id, name, name_key, kind) values (?, ?, ?, ?)', [
      input.id, name, comparable(name), input.kind,
    ]);
    if (!input.start) return;
    checkAmount(input.start.amount);
    const card = input.kind === 'credit_card';
    db.run(
      `insert into entries (id, kind, amount, entry_date, account_id, income_type)
       values (?, ?, ?, ?, ?, ?)`,
      [input.start.entryId, card ? 'starting_debt' : 'income', input.start.amount,
        input.start.date, input.id, card ? null : 'starting_balance'],
    );
  });
}

export function renameAccount(db: Database, id: string, input: string): void {
  transaction(db, () => {
    if (!first(db, 'select 1 from accounts where id = ?', [id])) fail('This account no longer exists.');
    const name = checkName(db, 'accounts', id, input);
    db.run('update accounts set name = ?, name_key = ? where id = ?', [name, comparable(name), id]);
  });
}

export function archiveAccount(db: Database, id: string): void {
  transaction(db, () => {
    const account = first<{ balance: number }>(
      db, 'select balance from account_balances where account_id = ?', [id]);
    if (!account) fail('This account no longer exists.');
    if (account.balance !== 0) fail('The balance must be zero before you archive this account.');
    db.run('update accounts set archived_at = ? where id = ? and archived_at is null', [
      new Date().toISOString(), id,
    ]);
  });
}
