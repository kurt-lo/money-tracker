import { createCsv } from '../csv';
import { type NamedEntry, openNamedLedger } from '../testing/named-ledger';

/** Reads CSV as a spreadsheet does. */
function parse(csv: string): string[][] {
  const rows: string[][] = [[]];
  for (const [, quoted, plain, end] of csv.slice(1).matchAll(/(?:"((?:[^"]|"")*)"|([^",\r\n]*))(,|\r\n)/g)) {
    rows.at(-1)!.push(quoted?.replaceAll('""', '"') ?? plain);
    if (end === '\r\n') rows.push([]);
  }
  return rows.slice(0, -1);
}

test('keeps difficult notes in one cell and never as a formula', () => {
  const l = openNamedLedger();
  l.account('Niño', 'cash');
  const notes = ['Rice, "special"\nand eggs', '=1+1', '+63917', '-5', '@sum', ' =1+1', '=HYPERLINK("x","y")', 'Plain'];
  notes.forEach((note, i) => l.create({
    id: `n${i}`, kind: 'expense', category: 'Food', amount: 100, date: `2026-12-0${i + 1}`, account: 'Niño', note,
  }));
  const csv = createCsv(l.db);
  expect(csv.startsWith('\uFEFFDate,Type,Amount')).toBe(true);
  const [header, ...rows] = parse(csv);
  expect(rows.every((r) => r.length === header.length)).toBe(true);
  const cells = rows.map((r) => r.at(-1)!).reverse();
  expect(cells[0]).toBe(notes[0]);
  expect(cells.at(-1)).toBe('Plain');
  cells.slice(1, -1).forEach((c) => expect(c).toMatch(/^'/));
});

test('lists every entry with its sources, and its amounts match the ledger', () => {
  const l = openNamedLedger();
  l.account('BPI', 'bank', 20000);
  l.account('GCash', 'ewallet');
  const entries: NamedEntry[] = [
    { id: 'pay', kind: 'income', type: 'salary', amount: 1500050, date: '2026-11-01', account: 'BPI' },
    { id: 'job', kind: 'income', type: 'Freelance', amount: 100, date: '2026-11-02', account: 'BPI' },
    { id: 'move', kind: 'transfer', amount: 100000, date: '2026-12-01', account: 'BPI', to: 'GCash',
      fee: { id: 'fee', amount: 1500 } },
    { id: 'split', kind: 'expense', category: 'Food', amount: 50000, date: '2026-12-02', account: 'GCash',
      tags: [{ income: 'start:BPI', amount: 20000 }, { income: 'pay', amount: 10000 }] },
  ];
  l.incomeLabel('Freelance');
  entries.forEach(l.create);
  const [, ...rows] = parse(createCsv(l.db));
  expect(rows).toHaveLength(l.count('entries'));
  expect(rows[0]).toEqual([
    '2026-12-02', 'Expense', '500', 'Food', 'GCash', '',
    'Starting balance 2026-10-01 BPI: 200; Salary 2026-11-01 BPI: 100', '200', '',
  ]);
  expect(rows.find((r) => r[1] === 'Transfer')!.slice(2, 6)).toEqual(['1000', '', 'BPI', 'GCash']);
  expect(rows.find((r) => r[3] === 'Salary')![2]).toBe('15000.50');
  expect(parse(createCsv(l.db))[0][3]).toBe('Label');
  expect(rows.find((r) => r[3] === 'Freelance')!.slice(0, 3)).toEqual(['2026-11-02', 'Income', '1']);
  const spent = rows.filter((r) => r[1] === 'Expense').reduce((sum, r) => sum + Number(r[2]) * 100, 0);
  expect(spent).toBe(l.totals().spent);
});
