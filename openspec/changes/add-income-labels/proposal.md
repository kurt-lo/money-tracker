# Proposal

## Why

Income can only be Salary, Bonus or Extra, so a gift, freelance pay and a refund all look the same and cannot be traced as a group. The owner wants to trace any money that comes in by a label they choose.

## What Changes

- Let the owner add, rename and archive their own income labels, next to the built-in Salary, Bonus and Extra.
- Give each income exactly one label, and let the owner add a label without leaving the income form.
- Show a label's total: what came in, what was spent, what is left, the categories it paid for and its incomes.
- Show an income's note in the Paydays list, so similar incomes can be told apart.
- Include labels in History search, the spreadsheet and backups. Backups made by earlier versions can still be restored.

**Out of scope:**

- Several labels on one income, because the same money would be counted more than once
- Labels on expenses, which already have categories
- Asking questions in words, which is planned in `ask-about-money`

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `money-entries`: Income uses a built-in or own label, and own labels can be managed
- `income-tracing`: Totals for a label, and notes in the list of incomes
- `spending-insights`: Search also finds income by its own label
- `data-export`: Backups and the spreadsheet include labels, and earlier backups can still be restored

## Impact

- **Records:** one database update that runs when the new version is first opened. Existing incomes keep their type.
- **Backups:** the file format changes. Earlier versions of the app cannot open new backups.
- **Screens:** the income form, Paydays, and Accounts and categories. A new screen shows one label.
- **Dependencies:** none added.
