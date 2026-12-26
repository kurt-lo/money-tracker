/** Text as compared for duplicates and search. SQLite only ignores case for A to Z, so "Ñ" needs this. */
export function comparable(text: string): string {
  return text.trim().normalize('NFC').toLowerCase();
}

/** The labels that every income can have. The last one is only for an account's starting balance. */
export const builtInIncomeLabels = {
  salary: 'Salary', bonus: 'Bonus', extra: 'Extra', starting_balance: 'Starting balance',
} as const;

/** The label of an income: the owner's own, or a built-in one. */
export function incomeLabel(income: { type: keyof typeof builtInIncomeLabels; labelName: string | null }): string {
  return income.labelName ?? builtInIncomeLabels[income.type];
}
