import { openDatabaseSync } from 'expo-sqlite';

import { type Database, prepareDatabase } from './database';

/** Opens a database file on the phone, creating or upgrading it when needed. */
export function openPhoneDatabase(name: string): Database {
  const sqlite = openDatabaseSync(name);
  const db: Database = {
    exec: (sql) => sqlite.execSync(sql),
    run: (sql, params = []) => void sqlite.runSync(sql, params),
    all: <T>(sql: string, params: (string | number | null)[] = []) => sqlite.getAllSync<T>(sql, params),
  };
  try {
    prepareDatabase(db);
  } catch (error) {
    sqlite.closeSync();
    throw error;
  }
  return db;
}
