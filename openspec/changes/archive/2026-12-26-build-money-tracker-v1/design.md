# Design

## Context

The app has a styled starting screen, linting and tests. An earlier version of this plan used Supabase, and its schema, functions and tests exist in `supabase/` but hold no real records. See proposal.md for motivation and scope. The constraints that shape the design are one owner, one Android phone, development on Windows, and full use without a connection.

UI mockup: `design/images/green-glass.png` in this repository, and the "Chosen design: green glass" row at https://claude.ai/artifact/82N6FjLDG9HDcqXkSNtgJg (private to its owner)

## Goals / Non-Goals

**Goals:**

- One place for balance, tagging and period rules, used by every screen
- Records that survive restarts, app updates and failed saves
- Database rules that can be tested on the development computer

**Non-Goals:**

- Syncing or a server of any kind
- Preparing the database for features listed as out of scope

## Decisions

### Stack: Expo and SQLite on the phone

The app uses Expo, React Native, TypeScript and NativeWind. Records are stored with `expo-sqlite`. Expo builds an APK that is installed directly.

```
  Screens
     |
  Ledger functions (TypeScript)   save, edit, delete, tag, archive
     |
  expo-sqlite, one database file  tables, constraints, views
     |
  Backup file / CSV               only when the owner exports
```

- **Supabase:** used in the earlier plan and dropped because the owner wants the app to work fully offline. It required sign-in, a waiting list and conflict limits. The cost is losing live Claude access and an online copy.
- **An ORM:** rejected because the schema is small and the existing views are already SQL.

### Data model

Amounts are integer centavos. Dates are calendar dates in Philippine time, not timestamps, so an entry never changes day.

| Table | Main fields |
|---|---|
| `accounts` | id, name, kind (`bank`, `ewallet`, `cash`, `credit_card`), archived_at |
| `categories` | id, name, is_default, archived_at |
| `entries` | id, kind, amount, entry_date, note, account_id, to_account_id, category_id, income_type, parent_id, created_at |
| `allocations` | expense_id, income_id, amount |

`entries.kind` is `income`, `expense`, `transfer` or `starting_debt`. Database constraints require the right fields for each kind. A starting balance is an `income` whose type is `starting_balance`, so it can fund expenses, and income totals leave it out. A transfer fee is an `expense` whose `parent_id` is the transfer.

One `entries` table is used instead of one per kind because history and search treat them alike.

Balances are calculated, never stored, so they cannot drift. At one person's volume this is cheap.

| Entry | Effect on `account_id` | Effect on `to_account_id` |
|---|---|---|
| income | + amount | |
| expense | - amount | |
| transfer | - amount | + amount |
| starting_debt | - amount | |

A card's balance is normally negative, and its debt is the negative of that balance. A card purchase is an ordinary expense, and a payment is an ordinary transfer.

### Income tags

`allocations` links expenses to incomes and supports splits. The account and the tag are deliberately independent: the account says where money was, and the tag says which income it used up.

This must always hold, and tests check it:

```
total money - card debt
    = unspent income - untagged spending - starting card debt
```

- **Calendar month or payday-to-payday tracing:** rejected because the owner spends old paydays in later months.
- **First in, first out without tags:** used only as the preselected default, because the owner wants the final say.

### SQLite rules

- Tables use `STRICT`, so a column cannot silently store the wrong type. IDs are UUID text, dates are `YYYY-MM-DD` text and amounts are integers.
- `CHECK` constraints and foreign keys enforce the fields for each kind. A trigger enforces rules that depend on the account type.
- Foreign keys are off by default in SQLite, so they are turned on each time the database opens.
- SQLite ignores letter case only for basic English letters. Names and search text are compared in TypeScript, so names such as "Niño" match too.
- The schema version is kept in `PRAGMA user_version`. Numbered migrations run in order when the app opens, each in a transaction.

The Postgres tables and views are ported with small changes. Row access rules and `owner_id` are dropped because the database has one owner.

### Writes go through ledger functions

Screens never write SQL. One TypeScript module creates, edits and deletes entries, accounts and categories. Each call checks the rules and saves the entry, tags and fee in one transaction. The rules in the Postgres functions move here, with the same messages for the owner.

All database calls use one connection and `expo-sqlite`'s synchronous functions, so nothing can run in the middle of a transaction. A second connection could miss the foreign key setting, and overlapping asynchronous saves could join each other's transaction. The calls briefly block the screen, which is acceptable for one person's records.

Each new entry gets its UUID when the form opens. Saving an ID that already exists does nothing, so a double tap stores one entry.

### Testing without a phone

The ledger functions use a small database interface with two versions: `expo-sqlite` in the app and Node's built-in SQLite in tests. The cases in `shared/cases/` run against the second. A short check on the phone covers `expo-sqlite` itself.

### Backup and restore

A backup is one JSON file with a format version and every row of the four tables. JSON was chosen over copying the database file because it can be checked before use and does not depend on the schema version that created it.

Restore first loads the file into a temporary in-memory database with the same constraints, and checks tag limits. Only then does it replace the phone's records, in one transaction. A failure at any point leaves the existing records in place.

### Privacy

- There is no sign-in. The phone's screen lock and Android's app storage protect the records.
- Android's automatic cloud backup is turned off for the app, so records are not copied to a Google account without the owner choosing it.
- Backup files are not encrypted, and the app says so when it creates one.

### Interface

The app has three tabs, Home, History and Paydays, with a permanent round Add button.

- **Payday strip:** each income is a bar that fills with category colors as it is spent, with the pale end showing what is left. It appears on Home and, larger, in the trace.
- **Fast entry:** Add opens on Expense with the number pad ready, and the last account, today's date and the oldest income with money left already chosen. A typical expense needs an amount, a category and Save.
- **Visible source:** "Came from" is always shown with the amount left after the expense, because the preselected value is a guess.
- **Look:** green glass. Translucent white cards, buttons and a floating menu bar sit on a soft green and blue background, with deep green (`#0B6B54`) for main actions and dark green text (`#10302A`) in the Onest typeface. Default category colors are Bills green, Food orange, Other blue and Fare lime. Color is never the only label.
- **Account stack:** Home shows accounts as overlapping wallet cards, each with its name and balance visible. Tapping a card brings it to the front. With more than four accounts, the stack scrolls.
- **Glass on Android:** cards and the menu bar use translucent color without blur, so scrolling stays smooth. The menu bar is nearly solid, so its labels stay readable over content.
- **Touch and text:** targets are at least 44 px and text contrast is at least 4.5:1.

```
  Home                    Add entry               Payday trace
  +------------------+    +------------------+    +------------------+
  |   Total money    |    | Exp | Inc | Tran |    | Salary, Nov 1    |
  |     P11,240      |    |       P20        |    | P1,200 left      |
  |   +- Cash -----+ |    | Fare Food Bills  |    +------------------+
  |  +- GCash ----+| |    | Paid with   Cash |    | [####=====--...] |
  | +- BPI ------+|| |    | Came from  Nov 1 |    | Bills     5,000  |
  | |      7,000 |+  |    | Date      Today  |    | Food      4,600  |
  | +------------+   |    | 1  2  3          |    +------------------+
  | Nov 1  [#####--.]|    | 4  5  6          |    | What it paid for |
  | (Home Hist Pay)+ |    | ( Save expense ) |    | Lunch       250  |
  +------------------+    +------------------+    +------------------+
```

## Risks / Trade-offs

- [The phone is lost, broken or reset, or the app is uninstalled] → Records since the last backup are lost. Backup and restore are in stage 1, before real use, and the setup guide says to keep a copy off the phone.
- [An app update damages records] → Migrations run in transactions and are tested on a database from the previous version. The owner makes a backup before updating.
- [A new APK is signed with a different key] → Android would refuse the update, and uninstalling would erase the records. All builds use the same signing key.
- [A backup file is read by someone else] → The app warns that the file is not encrypted.
- [Expenses are not logged] → Entry works offline and is kept to a few taps.
- [Translucent cards slow down scrolling on the phone] → Test early on the owner's phone, and use solid colors where needed.
- [Preselected tags are wrong] → The source is shown before saving and can be edited later.
- [App balance differs from the real one] → The owner adds the missed entry. Version 1 has no separate balance correction.
- [Tests use a different SQLite build from the phone] → The phone check in task 2.6 runs the same main operations.
- [Google tightens installs outside the Play Store in 2027] → Use a free hobbyist account if available, or install by USB.

## Migration Plan

1. Remove the Supabase files and settings from the repository. No records need moving.
2. Build stage 1, test backup and restore on the phone, then start recording real money.
3. Install later versions over the existing app, after making a backup.

To roll back, uninstall the app, install the previous APK and restore a backup that it supports. The owner can delete the empty online Supabase project at any time.
