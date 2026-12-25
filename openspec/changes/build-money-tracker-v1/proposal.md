# Proposal

## Why

Balances show how much money is left, but not which salary paid for what. This change builds a personal Android money tracker that ties every expense to the income it came from, and lets Claude answer questions such as "Where did my November 1 salary go?" from the same records.

## What Changes

- Add an Android app for one user, with a one-time sign-in that persists.
- Add bank, e-wallet, cash and credit card accounts, with total money and card debt shown separately.
- Record income, expenses and transfers in Philippine pesos. Income records the account it was stored in.
- Tag each expense with the income it came from, preselecting the oldest income with money left. An expense can be split across incomes.
- Allow new entries to be added offline and synced later without duplicates.
- Add spending views by period, category and account, plus searchable history.
- Add a data download, because the free database tier has no automatic backups.
- Add a read-only remote MCP server that Claude connects to with a secret key.

**Out of scope, planned for version 2 or later:**

- Full offline support: editing, deleting and managing accounts without a connection
- Budgets, savings goals, bill reminders, debts and receipt scanning
- An iPhone release
- Letting Claude add or change entries
- Multiple users or currencies

## Capabilities

### New Capabilities

- `app-access`: One-time sign-in and protection of the owner's data
- `accounts`: Account types, balances, total money and card debt
- `money-entries`: Recording, editing and deleting income, expenses and transfers, including categories
- `income-tracing`: Linking expenses to incomes and reporting what remains of each income
- `offline-entry`: Adding entries without a connection and syncing them
- `spending-insights`: Period totals, breakdowns, history and search
- `data-export`: Downloading a complete copy of the data
- `claude-access`: Read-only access for Claude through MCP

### Modified Capabilities

None.

## Impact

- **New code:** an Expo (React Native) Android app, a Supabase database schema and an MCP Edge Function. The project has no existing code.
- **External services:** Supabase (database, sign-in, function hosting), Expo (Android builds) and Claude (custom connector). All are expected to fit their free tiers.
- **Privacy:** financial records are stored in Supabase, and any records Claude looks up become part of that Claude conversation.
