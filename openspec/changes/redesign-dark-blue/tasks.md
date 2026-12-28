# Tasks

After each group, run lint, typecheck and all tests in `mobile/`.

## 1. Colors and shared parts

- [ ] 1.1 Put all colors in one file used by `tailwind.config.js` and the components, replace the colors written in components, and verify with a test that every text and background pair reaches 4.5 to 1
- [ ] 1.2 Add the `Icon` component and label icons, with a first letter for own labels, and verify with a test that each built-in label and an own label show the right one
- [ ] 1.3 Restyle the background, panels, buttons, choices, text fields, rows and error text, add the icon button and tabs, and verify that all existing screen tests pass
- [ ] 1.4 Use light status bar icons and dark system dialogs, and verify on the emulator with the phone in light mode that every screen, the calendar and a confirmation are dark and readable

## 2. Moving around

- [ ] 2.1 Restyle the menu bar with a separate round Add button, and verify with a test that tabs and Add work and the selected tab is announced
- [ ] 2.2 Restyle screen titles with Back and Cancel as icon buttons, and verify that tests can still find them by name
- [ ] 2.3 Redesign Home with the slanted shape, account cards, spending and paydays, replace the two bottom buttons with the menu button, add a Backup and restore row to Accounts and labels, and verify with a test that accounts, labels and backup open from it

## 3. History

- [ ] 3.1 Show one list with day headings, icons, plus signs for income and gray transfers, and verify the three kinds of entries and own label scenarios, and that older entries still load while scrolling
- [ ] 3.2 Move filters into a panel, show active filters above the list, and verify the choose, back button and clear scenarios
- [ ] 3.3 Restyle the spending summary, keeping the breakdown by account, and verify that its totals are unchanged

## 4. Entries

- [ ] 4.1 Add a footer to `Page`, keep Save in it on the entry form, and verify with a test that saving, errors and a double tap still work
- [ ] 4.2 Use icon buttons for labels and move Note into the details, and verify that adding a label or opening a detail keeps everything already entered
- [ ] 4.3 Check expense, income, transfer with a fee, change and delete on the emulator, including typing a note with the keyboard open

## 5. Paydays and details

- [ ] 5.1 Add the Money left, Used up and By label tabs with the combined amount left, and verify every Paydays in groups scenario
- [ ] 5.2 Redesign the details of a payday, income label and expense label, and verify that their amounts are unchanged and no white text is on the light part of the slanted shape

## 6. Remaining screens

- [ ] 6.1 Lay out Ask like a chat with the question box in the footer, and verify that the tests for answers, choices, cancel, errors and removing the model pass
- [ ] 6.2 Redesign Accounts and labels, including archived items, and verify its tests
- [ ] 6.3 Restyle the account, label, backup, untagged spending and add model screens, and verify their tests and compare each one with the mockup's style on the emulator

## 7. Final check

- [ ] 7.1 Check every screen on the emulator with normal and 1.3 times text size, including empty lists and errors, and fix anything cut off or covered
- [ ] 7.2 Set version 1.3.0 and `versionCode` 7, build a signed APK, install it over 1.2.0 on the emulator, and verify that all records, totals and a backup restore are unchanged
- [ ] 7.3 After a backup, install it on the owner's phone without clearing any record, and verify smooth scrolling in a long History, no light flash when opening, the same totals, and a question answered in airplane mode
