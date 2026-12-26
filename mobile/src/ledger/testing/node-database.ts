import { DatabaseSync } from 'node:sqlite';

import { type Database, prepareDatabase } from '../database';

/** The same database as on the phone, but run by Node for tests. */
export function openNodeDatabase(path = ':memory:', steps?: string[]): Database & { close(): void } {
  const sqlite = new DatabaseSync(path);
  const db: Database = {
    exec: (sql) => sqlite.exec(sql),
    run: (sql, params = []) => void sqlite.prepare(sql).run(...params),
    all: <T>(sql: string, params: (string | number | null)[] = []) =>
      sqlite.prepare(sql).all(...params).map((row) => ({ ...row })) as T[],
  };
  try {
    prepareDatabase(db, steps);
  } catch (error) {
    sqlite.close();
    throw error;
  }
  return { ...db, close: () => sqlite.close() };
}
