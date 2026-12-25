# Tasks

Sections 1 to 6 are stage 1, sections 7 and 8 are stage 2, and sections 9 and 10 are stage 3. The app is usable from the end of stage 1.

## 1. Project setup

- [ ] 1.1 Create the Expo TypeScript app with NativeWind and verify a styled screen opens on the Android phone
- [x] 1.2 Set up linting, type checking and a test runner, and verify all three commands pass
- [ ] 1.3 Set up the Supabase CLI project and verify an empty migration applies to a development database
- [x] 1.4 Add environment handling and ignore rules, and verify no secret appears in the app bundle or tracked files

## 2. Database

- [x] 2.1 Create the accounts, categories, entries, allocations and sync_status tables with constraints, and verify tests reject invalid entries of each kind
- [x] 2.2 Add Row Level Security and remove direct writes to entries and allocations, and verify a public-key-only request reads and writes nothing
- [x] 2.3 Add the create-entry function covering tags, splits, fees and repeated IDs, and verify tests show one copy after a retry and nothing saved after a failure
- [x] 2.4 Add edit and delete functions, and verify tests cover overused incomes and expenses that become untagged
- [x] 2.5 Add views for balances, income remainders and traces, and verify the balance equation in design.md holds across a mixed set of entries
- [x] 2.6 Create shared balance, period and tagging test cases, and verify the database passes them

## 3. Sign-in and app shell

- [ ] 3.1 Create the owner account, turn off sign-ups, and verify a registration request fails
- [ ] 3.2 Build the sign-in screen with a saved session, and verify the app reopens to Home both online and offline
- [ ] 3.3 Build the tabs, Add entry button and shared visual styles, and verify them against the mockup on the phone
- [ ] 3.4 Add sign-out with the unsynced-entry warning, and verify local data is removed

## 4. Accounts and categories

- [ ] 4.1 Build creating, renaming and archiving accounts with starting balances, and verify every accounts spec scenario
- [ ] 4.2 Build adding, renaming and archiving categories, and verify archived ones remain on past expenses

## 5. Offline storage and sync

- [ ] 5.1 Add the SQLite copy and waiting list, and verify a waiting entry survives a forced restart
- [ ] 5.2 Add ordered sync with retries, and verify a test that drops the response after saving leaves one copy
- [ ] 5.3 Add local balance and tagging calculations, and verify they pass the shared cases from 2.6
- [ ] 5.4 Add waiting and rejected states, and verify one rejected entry does not block unrelated ones

## 6. Adding and changing entries

- [ ] 6.1 Build expense entry with the preselected source and split proposal, and verify the 1,450 and 200 examples in the income-tracing spec
- [ ] 6.2 Build income and transfer entry with fees, and verify balances, spending and unspent income after each
- [ ] 6.3 Build editing and deleting, and verify offline attempts are refused with an explanation
- [ ] 6.4 Build an APK, install it, and verify entries added in airplane mode sync after reconnecting
- [ ] 6.5 Write docs/setup.md for Supabase, builds and installation, and verify by following it from a clean copy

## 7. Views

- [ ] 7.1 Build Home with total money, card debt, today, yesterday, payday strips and accounts, and verify it includes waiting entries
- [ ] 7.2 Build period selection and breakdowns, and verify tests for Monday weeks, month ends and a phone in another time zone
- [ ] 7.3 Build History with search and filters, and verify every history and search scenario
- [ ] 7.4 Build the Paydays list and trace, including split and untagged expenses, and verify category totals add up to the amount spent

## 8. Export

- [ ] 8.1 Add the complete export and a restore script, and verify a restored empty database has identical balances and remainders
- [ ] 8.2 Add CSV export, and verify commas, quotes, line breaks and formula-like notes in a spreadsheet
- [ ] 8.3 Document export and restore in docs/backup.md, and verify the steps work as written

## 9. MCP server

- [ ] 9.1 Deploy the function with the key check and `get_balances` only, connect it to Claude, and verify a real question works on the website and in the phone app
- [ ] 9.2 Add the read-only database role and views, and verify write attempts through it fail
- [ ] 9.3 Add `list_transactions`, `summarize_spending` and `compare_periods`, and verify results against the shared test cases
- [ ] 9.4 Add `list_incomes` and `trace_income`, and verify single and multiple matches
- [ ] 9.5 Add last-sync details to every tool, and verify missing, wrong and replaced keys return no financial data
- [ ] 9.6 Write docs/claude-connector.md covering setup and key replacement, and verify by replacing the key

## 10. Final integration check

- [ ] 10.1 Add an income, transfer, card purchase, card payment and split expense on the phone, and verify the app, export and Claude report the same balances and trace
- [ ] 10.2 Ask Claude the three example questions from the original request, and verify each answer against the app
