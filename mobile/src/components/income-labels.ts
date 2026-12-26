import { incomeTypes } from '@/components/entry-labels';
import type { Database } from '@/ledger/database';
import { addPaydays, listPaydays } from '@/ledger/paydays';
import { listIncomeLabels } from '@/ledger/queries';

/** Every income label, built-in ones first, with its incomes and what they add up to. */
export function listLabelIncomes(db: Database) {
  const all = listPaydays(db);
  return [
    ...incomeTypes.map((t) => ({ id: t.value as string, name: t.label as string, own: false, archived: false })),
    ...listIncomeLabels(db).map((l) => ({ ...l, own: true })),
  ].map((label) => {
    const paydays = all.filter((p) => (p.labelId ?? p.type) === label.id);
    return { ...label, paydays, ...addPaydays(paydays) };
  });
}
