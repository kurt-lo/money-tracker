import { fail } from './errors';
import { migrations } from './migrations';

export type Value = string | number | null;

/**
 * The few SQLite calls the ledger needs. They are synchronous and share one connection,
 * so nothing else can run in the middle of a transaction.
 */
export type Database = {
  exec(sql: string): void;
  run(sql: string, params?: Value[]): void;
  all<T>(sql: string, params?: Value[]): T[];
};

export function first<T>(db: Database, sql: string, params: Value[] = []): T | undefined {
  return db.all<T>(sql, params)[0];
}

/** Saves everything `work` does, or nothing if it throws. */
export function transaction<T>(db: Database, work: () => T): T {
  db.exec('begin immediate');
  try {
    const result = work();
    db.exec('commit');
    return result;
  } catch (error) {
    try {
      db.exec('rollback');
    } catch {
      // SQLite has already rolled back after some errors. The first error is the useful one.
    }
    throw error;
  }
}

/** Turns on foreign keys and brings the tables up to the latest version. */
export function prepareDatabase(db: Database, steps: string[] = migrations): void {
  db.exec('pragma foreign_keys = on');
  const version = first<{ user_version: number }>(db, 'pragma user_version')!.user_version;
  if (version > steps.length) {
    fail('These records were saved by a newer version of the app. Install the newer version to open them.');
  }
  steps.slice(version).forEach((sql, i) => {
    transaction(db, () => {
      db.exec(sql);
      db.exec(`pragma user_version = ${version + i + 1}`);
    });
  });
}
