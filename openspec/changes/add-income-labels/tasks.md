# Tasks

## 1. Records

- [ ] 1.1 Add a migration for income labels and the link from entries, and verify with a test that a version 1 database keeps every record, balance and remainder
- [ ] 1.2 Add functions to create, rename and archive labels, and verify tests for duplicate names, built-in names and archived labels
- [ ] 1.3 Save and change income with a built-in or own label, and verify tests that amounts, accounts and tags are unchanged when only the label changes

## 2. Backups and spreadsheet

- [ ] 2.1 Save a backup file made by version 1.0.0 with made-up records as a test case, add backup format 2, and verify tests that both formats restore correctly
- [ ] 2.2 Show own labels in the CSV file, and verify its test
- [ ] 2.3 Update docs/backup.md with what older and newer versions can open, and verify it against the test results

## 3. Screens

- [ ] 3.1 Use one display name with the label, date and note in Home, History, Paydays, search and the list of sources, and verify the two-gifts and label search scenarios
- [ ] 3.2 Choose or add a label in the income form, and verify that the typed amount is kept
- [ ] 3.3 Rename and archive labels in Accounts and categories, and verify each label scenario
- [ ] 3.4 Add the label screen with totals, categories and incomes, opened from Paydays, and verify its totals match the sum of its paydays

## 4. Final check

- [ ] 4.1 Build a signed APK, install it over the current version on the emulator, and verify all records remain and an old and a new backup both restore
- [ ] 4.2 Install it on the owner's phone after a backup, add an own label, and verify its totals
