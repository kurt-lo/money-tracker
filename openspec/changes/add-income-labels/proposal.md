# Proposal

## Why

Income can only be Salary, Bonus or Extra, so a gift, freelance pay and a refund all look the same and cannot be traced as a group. The owner wants to trace any money that comes in by a label they choose. Expenses already have this through categories, but the expense form cannot add one and nothing shows which income paid for a category.

## What Changes

- Let the owner add, rename and archive their own income labels, next to the built-in Salary, Bonus and Extra.
- Give each income exactly one label, and let the owner add a label without leaving the income form.
- Show a label's total: what came in, what was spent, what is left, the categories it paid for and its incomes.
- Call expense categories "labels" too, and let the owner add one without leaving the expense form.
- Show an expense label's total, its expenses and which incomes paid for them.
- Show an income's note in the Paydays list, so similar incomes can be told apart.
- Include labels in History search, the spreadsheet and backups. Backups made by earlier versions can still be restored.

**Out of scope:**

- Several labels on one income or expense, because the same money would be counted more than once
- Labels on transfers, which are not income or spending
- Asking questions in words, which is planned in `ask-about-money`

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `money-entries`: Income uses a built-in or own label, and own labels can be managed. Categories become expense labels that can be added from the expense form
- `income-tracing`: Totals for an income label, which incomes paid for an expense label, and notes in the list of incomes
- `spending-insights`: Search also finds income by its own label
- `data-export`: Backups and the spreadsheet include labels, and earlier backups can still be restored

## Impact

- **Records:** one database update that runs when the new version is first opened. Existing incomes keep their type, and existing categories become expense labels without a change to the records.
- **Backups:** the file format changes. Earlier versions of the app cannot open new backups.
- **Screens:** the income and expense forms, Paydays, History, and Accounts and categories, which becomes Accounts and labels. New screens show one income label and one expense label.
- **Dependencies:** none added.
