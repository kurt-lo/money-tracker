import { checkName } from './accounts';
import { type Database, first, transaction } from './database';
import { fail } from './errors';
import { comparable } from './names';

/** Income and expenses have separate labels. Expense labels are stored as categories. */
export type LabelSide = 'income' | 'expense';
const tables = { income: 'income_labels', expense: 'categories' } as const;

/** Saves a label. Does nothing if its ID was already saved. */
export function createLabel(db: Database, side: LabelSide, id: string, input: string): void {
  const table = tables[side];
  transaction(db, () => {
    if (first(db, `select 1 from ${table} where id = ?`, [id])) return;
    const name = checkName(db, table, id, input);
    db.run(`insert into ${table} (id, name, name_key) values (?, ?, ?)`, [id, name, comparable(name)]);
  });
}

function checkOwn(db: Database, side: LabelSide, id: string, action: 'renamed' | 'archived'): void {
  const own = side === 'income' ? '' : 'and is_default = 0';
  if (!first(db, `select 1 from ${tables[side]} where id = ? ${own}`, [id])) {
    fail(`Only labels you added can be ${action}.`);
  }
}

export function renameLabel(db: Database, side: LabelSide, id: string, input: string): void {
  transaction(db, () => {
    checkOwn(db, side, id, 'renamed');
    const name = checkName(db, tables[side], id, input);
    db.run(`update ${tables[side]} set name = ?, name_key = ? where id = ?`, [name, comparable(name), id]);
  });
}

/** Hides a label from new entries. Entries that have it keep it. */
export function archiveLabel(db: Database, side: LabelSide, id: string): void {
  transaction(db, () => {
    checkOwn(db, side, id, 'archived');
    db.run(`update ${tables[side]} set archived_at = ? where id = ? and archived_at is null`, [
      new Date().toISOString(), id,
    ]);
  });
}
