import { checkName } from './accounts';
import { type Database, first, transaction } from './database';
import { fail } from './errors';
import { comparable } from './names';

/** Saves a category. Does nothing if its ID was already saved. */
export function createCategory(db: Database, id: string, input: string): void {
  transaction(db, () => {
    if (first(db, 'select 1 from categories where id = ?', [id])) return;
    const name = checkName(db, 'categories', id, input);
    db.run('insert into categories (id, name, name_key) values (?, ?, ?)', [id, name, comparable(name)]);
  });
}

function checkOwn(db: Database, id: string, action: 'renamed' | 'archived'): void {
  if (!first(db, 'select 1 from categories where id = ? and is_default = 0', [id])) {
    fail(`Only categories you added can be ${action}.`);
  }
}

export function renameCategory(db: Database, id: string, input: string): void {
  transaction(db, () => {
    checkOwn(db, id, 'renamed');
    const name = checkName(db, 'categories', id, input);
    db.run('update categories set name = ?, name_key = ? where id = ?', [name, comparable(name), id]);
  });
}

export function archiveCategory(db: Database, id: string): void {
  transaction(db, () => {
    checkOwn(db, id, 'archived');
    db.run('update categories set archived_at = ? where id = ? and archived_at is null', [
      new Date().toISOString(), id,
    ]);
  });
}
