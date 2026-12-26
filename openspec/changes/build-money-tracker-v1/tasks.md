# Tasks

Sections 1 to 7 are stage 1, and sections 8 to 10 are stage 2. The app is ready for real records at the end of stage 1.

## 1. Project setup

- [x] 1.1 Create the Expo TypeScript app with NativeWind and verify a styled screen opens on the Android phone
- [x] 1.2 Set up linting, type checking and a test runner, and verify all three commands pass
- [x] 1.3 Add `expo-sqlite` and turn off Android cloud backup, and verify a test database keeps a row after the app restarts on the phone

## 2. Database

- [x] 2.1 Add the database interface, numbered migrations and the accounts, categories, entries and allocations tables, and verify tests reject invalid entries of each kind and reopening does not repeat a migration
- [x] 2.2 Port the views for balances, income remainders, traces and untagged spending, and verify the balance equation in design.md holds across a mixed set of entries
- [x] 2.3 Add creating entries with tags, splits and fees, and verify tests show one copy after a repeated save and nothing saved after a failure
- [x] 2.4 Add editing and deleting entries, and verify tests cover overused incomes and expenses that become untagged
- [x] 2.5 Add account, category and period functions, and verify every case in `shared/cases/` passes
- [x] 2.6 Run creating, editing, deleting and a failed save on the phone, and verify the results match the tests
- [x] 2.7 Remove `supabase/`, the Supabase app settings, their tests and the related secret check, and verify no Supabase reference remains outside `openspec/` and all checks pass

## 3. App shell

- [x] 3.1 Build the tabs, Add entry button and shared visual styles, and verify them against the mockup on the phone

## 4. Accounts and categories

- [x] 4.1 Build creating, renaming and archiving accounts with starting balances, and verify every accounts spec scenario
- [x] 4.2 Build adding, renaming and archiving categories, and verify archived ones remain on past expenses

## 5. Entries and basic views

- [ ] 5.1 Build expense entry with the preselected source and split proposal, and verify the 1,450 and 200 examples in the income-tracing spec
- [ ] 5.2 Build income and transfer entry with fees, and verify balances, spending and unspent income after each
- [ ] 5.3 Build a basic Home with total money, card debt and accounts, and verify it updates after each kind of entry
- [ ] 5.4 Build a basic History list grouped by date, and verify the history spec scenario
- [ ] 5.5 Build editing and deleting from History, and verify the editing and deleting scenarios

## 6. Backup and restore

- [ ] 6.1 Add the complete backup with save and share, and verify it works in airplane mode and contains every record
- [ ] 6.2 Add restore with checks and confirmation, and verify an empty app ends with identical balances, remainders and traces
- [ ] 6.3 Verify damaged, incomplete and unsupported files, and a failure during restore, leave existing records unchanged

## 7. Install and first use

- [ ] 7.1 Build an APK, install it, and verify adding, editing and deleting entries in airplane mode
- [ ] 7.2 Install a second build over the first, and verify all records remain
- [ ] 7.3 Write docs/setup.md for builds, installation and updates, and docs/backup.md for backup and restore, and verify by following both

## 8. Full views

- [ ] 8.1 Complete Home with today, yesterday, payday strips and the account stack, and verify it against the mockup
- [ ] 8.2 Build period selection and breakdowns, and verify tests for Monday weeks, month ends and a phone in another time zone
- [ ] 8.3 Add search and filters to History, and verify every search scenario
- [ ] 8.4 Build the Paydays list and trace, including split and untagged expenses, and verify category totals add up to the amount spent

## 9. Spreadsheet download

- [ ] 9.1 Add CSV export, and verify commas, quotes, line breaks and formula-like notes in a spreadsheet

## 10. Final check

- [ ] 10.1 Add an income, transfer, card purchase, card payment and split expense on the phone, and verify Home, History, Paydays, the CSV file and a restored backup agree
