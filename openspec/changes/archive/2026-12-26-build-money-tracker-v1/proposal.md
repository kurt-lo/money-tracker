# Proposal

## Why

Balances show how much money is left, but not which salary paid for what. This change builds a personal Android money tracker that ties every expense to the income it came from and works entirely on the phone, with or without a connection.

## What Changes

- Add an Android app for one user that stores all records in SQLite on the phone, with no account or server.
- Add bank, e-wallet, cash and credit card accounts, with total money and card debt shown separately.
- Record income, expenses and transfers in Philippine pesos. Income records the account it was stored in.
- Tag each expense with the income it came from, preselecting the oldest income with money left. An expense can be split across incomes.
- Add spending views by period, category and account, plus searchable history.
- Add backup and restore, because the phone holds the only copy, and a CSV download for spreadsheets.
- Remove the Supabase files and settings created for an earlier version of this plan.

**Out of scope, possible later:**

- Asking questions in the app through an on-phone AI model, after testing small models on the owner's phone
- Live access for Claude, which would need records stored online
- App lock with a PIN or fingerprint. Version 1 relies on the phone's screen lock.
- Budgets, savings goals, bill reminders, debts and receipt scanning
- An iPhone release
- Syncing between devices, multiple users or multiple currencies

## Capabilities

### New Capabilities

- `accounts`: Account types, balances, total money and card debt
- `money-entries`: Recording, editing and deleting income, expenses and transfers on the phone, including categories
- `income-tracing`: Linking expenses to incomes and reporting what remains of each income
- `spending-insights`: Period totals, breakdowns, history and search
- `data-export`: Backing up, restoring and downloading the data

### Modified Capabilities

None.

## Impact

- **Code:** the Expo (React Native) app in `mobile/` gains a SQLite database and all screens. The `supabase/` directory and the app's Supabase settings are removed. The test cases in `shared/cases/` are kept.
- **Dependencies:** Expo packages for SQLite, files, sharing and choosing a file.
- **External services:** Expo, for Android builds only.
- **Privacy:** records leave the phone only in files the owner exports.
