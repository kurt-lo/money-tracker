import cases from '../../../../shared/cases/ledger.json';
import old from './fixtures/backup-1.json';
import { backupName, createBackup, readBackup, restoreBackup } from '../backup';
import type { Database } from '../database';
import { type NamedEntry, openNamedLedger } from '../testing/named-ledger';
import { openNodeDatabase } from '../testing/node-database';

const snapshot = (db: Database) =>
  ['account_balances', 'income_remainders', 'income_trace', 'untagged_expenses', 'money_summary', 'categories', 'income_labels', 'entries', 'allocations']
    .map((name) => db.all(`select * from ${name}`).map((row) => JSON.stringify(row)).sort());

/** The case with a card, a fee, a split and an untagged expense, plus archived and unusual names. */
function fullLedger() {
  const l = openNamedLedger();
  const c = cases[2];
  for (const a of c.accounts) l.account(a.id, a.kind, a.start);
  for (const e of c.entries) l.create(e as NamedEntry);
  l.account('Old "Niño" wallet, 1', 'ewallet');
  l.archiveAccount('Old "Niño" wallet, 1');
  l.category('Health');
  l.archiveCategory('Health');
  l.incomeLabel('Freelance');
  l.incomeLabel('Raket');
  l.create({ id: 'free', kind: 'income', type: 'Freelance', amount: 500, date: '2026-12-26', account: 'bpi' });
  l.create({ id: 'raket', kind: 'income', type: 'Raket', amount: 700, date: '2026-12-26', account: 'bpi' });
  l.archiveIncomeLabel('Raket');
  l.create({ id: 'n', kind: 'income', type: 'bonus', amount: 1, date: '2026-12-26', account: 'bpi', note: '=1+1,\n"₱" 🎉' });
  return l;
}
const read = (text: string) => readBackup(text, openNodeDatabase());
/** A backup of the full ledger with something changed in it. */
const changed = (change: (data: any) => void) => {
  const data = JSON.parse(createBackup(fullLedger().db));
  change(data);
  return JSON.stringify(data);
};

test('restoring into an empty app gives identical balances, remainders and traces', () => {
  const { db } = fullLedger();
  const text = createBackup(db);
  const copy = openNodeDatabase();
  restoreBackup(copy, read(text));
  expect(snapshot(copy)).toEqual(snapshot(db));
  // Every row and column survives, including order and creation times.
  const rows = (t: string) => ({ ...JSON.parse(t), createdAt: '' });
  const sorted = (t: string) => Object.values(rows(t)).map((v) => Array.isArray(v) ? v.map((r) => JSON.stringify(r)).sort() : v);
  expect(sorted(createBackup(copy))).toEqual(sorted(text));
  // The restored records follow the same rules as before.
  const l = openNamedLedger(copy);
  expect(() => l.account('BPI', 'bank')).toThrow('already have');
});

test('restores a backup made by version 1.0.0', () => {
  const copy = openNodeDatabase();
  restoreBackup(copy, read(JSON.stringify(old.backup)));
  const sorted = (rows: unknown[]) => rows.map((r) => JSON.stringify(r)).sort();
  for (const [view, rows] of Object.entries(old.expected)) {
    expect(sorted(copy.all(`select * from ${view}`))).toEqual(sorted(rows));
  }
  const types = (rows: any[]) => rows.map((r) => `${r.id} ${r.income_type}`).sort();
  expect(types(copy.all('select id, income_type from entries'))).toEqual(types(old.backup.entries));
  expect(copy.all('select * from income_labels')).toEqual([]);
  expect(copy.all('select 1 from entries where label_id is not null')).toEqual([]);
});

test('restoring replaces records that were already there', () => {
  const backup = read(createBackup(fullLedger().db));
  const other = openNamedLedger();
  other.account('Other bank', 'bank', 99);
  restoreBackup(other.db, backup);
  expect(snapshot(other.db)).toEqual(snapshot(fullLedgerFrom(backup)));
});
function fullLedgerFrom(backup: ReturnType<typeof read>) {
  const db = openNodeDatabase();
  restoreBackup(db, backup);
  return db;
}

const whole = createBackup(fullLedger().db);
test.each<[string, string, string]>([
  ['an empty file', '', 'damaged'],
  ['another kind of file', '%PDF-1.7', 'damaged'],
  ['JSON from something else', '{"accounts":[]}', 'damaged'],
  ['a bare null', 'null', 'damaged'],
  ['half a file', whole.slice(0, whole.length / 2), 'damaged'],
  ['a newer format', changed((d) => (d.format = 3)), 'different version'],
  ['a missing table', changed((d) => delete d.allocations), 'damaged'],
  ['a missing column', changed((d) => delete d.entries[0].amount), 'damaged'],
  ['an unknown column', changed((d) => (d.entries[0].extra = 1)), 'damaged'],
  ['an amount that is text', changed((d) => (d.entries[0].amount = 'lots')), 'damaged'],
  ['a value that is a list', changed((d) => (d.entries[0].note = [])), 'damaged'],
  ['missing labels', changed((d) => delete d.income_labels), 'damaged'],
  ['a label that does not exist', changed((d) => d.income_labels.shift()), 'damaged'],
  ['a missing account', changed((d) => d.accounts.shift()), 'damaged'],
  ['a missing income', changed((d) => (d.entries = d.entries.filter((e: any) => e.income_type !== 'salary'))), 'damaged'],
  ['an overspent income', changed((d) => (d.entries.find((e: any) => e.income_type === 'salary').amount = 1)), 'damaged'],
  ['missing default categories', changed((d) => (d.categories = d.categories.filter((c: any) => c.name !== 'Other'))), 'damaged'],
])('refuses %s', (_name, text, message) => {
  expect(() => read(text)).toThrow(message);
});

test('a restore that fails partway keeps the existing records', () => {
  const l = fullLedger();
  const before = snapshot(l.db);
  const backup = read(createBackup(l.db));
  let inserts = 0;
  const failing: Database = {
    ...l.db,
    run: (sql, params) => {
      if (sql.startsWith('insert') && ++inserts === 12) throw new Error('disk full');
      l.db.run(sql, params);
    },
  };
  expect(() => restoreBackup(failing, backup)).toThrow('disk full');
  expect(inserts).toBe(12);
  expect(snapshot(l.db)).toEqual(before);
});

test('names files by Philippine date and time', () => {
  expect(backupName(new Date('2026-12-25T17:05:00Z'))).toBe('money-tracker-2026-12-26-0105');
});
