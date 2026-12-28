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

const opened = new Map<string, Database>();

/**
 * Opens a database file on the phone, creating or upgrading it when needed.
 * It stays open while the app runs. Leaving with Back and returning draws the screens again, and by then
 * expo-sqlite may have thrown away a connection that nothing was using.
 */
export function openPhoneDatabase(name: string): Database {
  const db = opened.get(name) ?? open(name).db;
  opened.set(name, db);
  return db;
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
