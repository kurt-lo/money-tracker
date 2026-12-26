import { type Database, first, prepareDatabase, transaction, type Value } from './database';
import { today } from './dates';
import { fail } from './errors';
import { comparable } from './names';

// The columns of backup format 2. Format 1 is the same without income labels. Every format must stay readable.
const tables = {
  accounts: ['id', 'name', 'kind', 'archived_at', 'created_at'],
  categories: ['id', 'name', 'is_default', 'archived_at', 'created_at'],
  income_labels: ['id', 'name', 'archived_at', 'created_at'],
  entries: [
    'id', 'kind', 'amount', 'entry_date', 'note', 'account_id', 'to_account_id', 'category_id',
    'income_type', 'label_id', 'parent_id', 'created_at',
  ],
  allocations: ['expense_id', 'income_id', 'amount'],
} as const;
type TableName = keyof typeof tables;
type Row = Record<string, Value>;

const tableNames = Object.keys(tables) as TableName[];
const app = 'money-tracker';
const format = 2;

export type Backup = { createdAt: string; rows: Record<TableName, Row[]> };

/** Every record as the text of one backup file. */
export function createBackup(db: Database, now: Date = new Date()): string {
  const rows = Object.fromEntries(
    tableNames.map((name) => [name, db.all<Row>(`select ${tables[name]} from ${name} order by rowid`)]),
  );
  return JSON.stringify({ app, format, createdAt: now.toISOString(), ...rows });
}

/** For example "money-tracker-2026-12-26-1430", in Philippine time. */
export function backupName(now: Date = new Date()): string {
  const time = new Date(now.getTime() + 8 * 60 * 60 * 1000).toISOString().slice(11, 16).replace(':', '');
  return `money-tracker-${today(now)}-${time}`;
}

function insertRows(db: Database, rows: Backup['rows']): void {
  for (const name of tableNames) {
    const named = name !== 'entries' && name !== 'allocations';
    const columns = [...tables[name], ...(named ? ['name_key'] : [])];
    const sql = `insert into ${name} (${columns}) values (${columns.map(() => '?')})`;
    // Fees point to their transfer, so transfers go in first.
    const ordered =
      name === 'entries'
        ? [...rows.entries.filter((r) => !r.parent_id), ...rows.entries.filter((r) => r.parent_id)]
        : rows[name];
    for (const row of ordered) {
      const values = tables[name].map((column) => row[column]);
      db.run(sql, named ? [...values, comparable(String(row.name))] : values);
    }
  }
}

/** Rules that the tables cannot check by themselves. */
function checkTotals(db: Database): void {
  const broken = first(
    db,
    `select 1 from income_remainders where remaining < 0
     union all
     select 1 from allocations al join entries e on e.id = al.expense_id
       group by al.expense_id having sum(al.amount) > e.amount
     union all
     select 1 from account_balances where archived_at is not null and balance <> 0
     union all
     select 1 where (select count(*) from categories where is_default = 1 and name = 'Other') <> 1`,
  );
  if (broken) throw new Error('The records in the backup do not add up.');
}

/**
 * Reads a backup file and tries it in an empty temporary database, so a damaged file is refused
 * before any record on the phone is touched.
 */
export function readBackup(text: string, temporary: Database): Backup {
  const damaged = 'This file is damaged or is not a Money Tracker backup.';
  let data: Record<string, unknown>;
  try {
    data = JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch {
    fail(damaged);
  }
  if (data?.app !== app || typeof data.format !== 'number') fail(damaged);
  if (data.format !== 1 && data.format !== format) {
    fail('This backup was made by a different version of the app. Update the app and try again.');
  }
  try {
    if (Number.isNaN(Date.parse(data.createdAt as string))) throw new Error('No date.');
    const rows = {} as Backup['rows'];
    for (const name of tableNames) {
      // Backups from version 1.0.0 have no income labels.
      if (data.format === 1 && name === 'income_labels') {
        rows[name] = [];
        continue;
      }
      const list = data[name] as Row[];
      const expected = tables[name].filter((c) => data.format !== 1 || c !== 'label_id').sort().join();
      for (const row of list) {
        if (Object.keys(row).sort().join() !== expected) throw new Error(`Unexpected columns in ${name}.`);
      }
      rows[name] = data.format === 1 && name === 'entries' ? list.map((row) => ({ ...row, label_id: null })) : list;
    }
    prepareDatabase(temporary);
    replaceRecords(temporary, rows);
    return { createdAt: data.createdAt as string, rows };
  } catch {
    fail(damaged);
  }
}

function replaceRecords(db: Database, rows: Backup['rows']): void {
  transaction(db, () => {
    for (const name of [...tableNames].reverse()) db.run(`delete from ${name}`);
    insertRows(db, rows);
    checkTotals(db);
  });
}

/** Replaces every record with the ones in the backup, or changes nothing if that fails. */
export function restoreBackup(db: Database, backup: Backup): void {
  replaceRecords(db, backup.rows);
}

export function countRecords(db: Database): { accounts: number; entries: number } {
  return first(
    db, 'select (select count(*) from accounts) as accounts, (select count(*) from entries) as entries')!;
}
