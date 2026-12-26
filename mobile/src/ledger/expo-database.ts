import { openDatabaseSync, type SQLiteOpenOptions } from 'expo-sqlite';

import { type Database, prepareDatabase } from './database';

function open(name: string, options?: SQLiteOpenOptions) {
  const sqlite = openDatabaseSync(name, options);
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
  return { db, close: () => sqlite.closeSync() };
}

/** Opens a database file on the phone, creating or upgrading it when needed. */
export function openPhoneDatabase(name: string): Database {
  return open(name).db;
}

/** Runs `work` with an empty database that is kept in memory and then thrown away. */
export function withTemporaryDatabase<T>(work: (db: Database) => T): T {
  const { db, close } = open(':memory:', { useNewConnection: true });
  try {
    return work(db);
  } finally {
    close();
  }
}
