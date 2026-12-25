# Design

## Context

This is a new project with no existing code. See proposal.md for motivation and scope. The constraints that shape the design are one owner, one Android phone, development on Windows, free service tiers, and a database Claude can reach while the phone is off.

UI mockup: `design/images/green-glass.png` in this repository, and the "Chosen design: green glass" row at https://claude.ai/artifact/82N6FjLDG9HDcqXkSNtgJg (private to its owner)

## Goals / Non-Goals

**Goals:**

- One source of truth for balance and trace rules, shared by the app and the MCP server
- Few services and one language (TypeScript, plus SQL)
- Access rules enforced by the database, not only by application code

**Non-Goals:**

- Syncing changes between several devices
- A general offline sync engine. Version 2 can extend the queue described below.

## Decisions

### Stack: Expo and Supabase only

The app uses Expo, React Native, TypeScript and NativeWind. Supabase provides Postgres, sign-in and an Edge Function for MCP. Expo builds an APK that is installed directly.

```
  Expo app (Android) --- owner session ---> Supabase Postgres
     |  SQLite copy + waiting list             ^
                                               | read-only role
  Claude --- secret key ---> MCP Edge Function-+
```

- **Python backend:** rejected because it adds a second language and host for work Supabase already does.
- **Next.js on Vercel:** rejected because no web page is needed.
- **PWA:** replaced by Android, which installs for free and gives dependable SQLite storage.

### Data model

Amounts are integer centavos. Dates are calendar dates in Philippine time, not timestamps, so an entry never changes day.

| Table | Main fields |
|---|---|
| `accounts` | id, owner_id, name, kind (`bank`, `ewallet`, `cash`, `credit_card`), archived_at |
| `categories` | id, owner_id, name, archived_at |
| `entries` | id, owner_id, kind, amount, entry_date, note, account_id, to_account_id, category_id, income_type, parent_id, created_at |
| `allocations` | expense_id, income_id, amount |
| `sync_status` | owner_id, last_synced_at |

`entries.kind` is `income`, `expense`, `transfer` or `starting_debt`. Database constraints require the right fields for each kind. A starting balance is an `income` whose type is `starting_balance`, so it can fund expenses, and income totals leave it out. A transfer fee is an `expense` whose `parent_id` is the transfer.

One `entries` table is used instead of one per kind because history, search and sync treat them alike.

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

### Writes go through database functions

Creating or editing an entry calls one Postgres function that saves the entry, tags and fee in a single transaction, and locks the affected incomes while checking their limits. Clients have no direct write access to `entries` or `allocations`, so these rules cannot be skipped.

### Offline adding

SQLite on the phone holds a copy of reference data, recent entries and per-income remainders, plus a waiting list. Saving writes to the waiting list first, online or not, so there is only one save path.

- The phone creates each entry's UUID. The create function treats a repeated ID as already saved.
- Entries are sent in the order they were added, so an income arrives before expenses tagged to it. If an income is rejected, its dependent entries wait for it.
- Editing, deleting and managing accounts require a connection and an empty waiting list. This removes the need to resolve conflicts.
- After each sync, the app refreshes its copy and `last_synced_at` is updated.

A sync service or library was rejected because one device adding entries does not need one.

### App security

- The owner account is created in the Supabase dashboard, and sign-ups are disabled.
- Row Level Security is enabled on every table with `owner_id = auth.uid()`. The public key in the APK grants nothing by itself.
- The session is kept in Android's secure storage.
- Service-role credentials never go in the app or repository.

### MCP security

Claude sends a random key of at least 32 bytes in the `Authorization: Bearer` header. The function stores only its SHA-256 hash as a secret and compares hashes in constant time. Built-in Supabase token checking is turned off for this function because the key is not a Supabase token, so the key check must run before anything else.

The function connects with a dedicated Postgres role that has only `SELECT` on reporting views. It does not use the service role. Keys and financial data are not logged.

OAuth was rejected for version 1 because it needs a hosted approval page and mainly helps with several users. The tools would not change if it is added later.

### MCP tools

| Tool | Purpose |
|---|---|
| `get_balances` | Accounts, total money, card debt |
| `list_transactions` | Filtered, paged list |
| `summarize_spending` | Period totals by category or account |
| `compare_periods` | Two summaries and their differences |
| `list_incomes` | Find incomes by type, amount or date |
| `trace_income` | Where one income went and what is left |

All tools are marked read-only. Named periods are resolved on the server in `Asia/Manila`, and results repeat the exact dates used. Notes are returned as data fields, and tool descriptions say that notes are not instructions.

### Interface

The app has three tabs, Home, History and Paydays, with a permanent round Add button.

- **Payday strip:** each income is a bar that fills with category colors as it is spent, with the pale end showing what is left. It appears on Home and, larger, in the trace.
- **Fast entry:** Add opens on Expense with the number pad ready, and the last account, today's date and the oldest income with money left already chosen. A typical expense needs an amount, a category and Save.
- **Visible source:** "Came from" is always shown with the amount left after the expense, because the preselected value is a guess.
- **Look:** green glass. Translucent white cards, buttons and a floating menu bar sit on a soft green and blue background, with deep green (`#0B6B54`) for main actions and dark green text (`#10302A`) in the Onest typeface. Default category colors are Bills green, Food orange, Other blue and Fare lime. Color is never the only label.
- **Account stack:** Home shows accounts as overlapping wallet cards, each with its name and balance visible. Tapping a card brings it to the front. With more than four accounts, the stack scrolls.
- **Glass on Android:** blur is limited to a few large surfaces such as the menu bar. Other cards use translucent color without blur, so scrolling stays smooth.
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

- [Expenses are not logged] → Entry works offline and is kept to a few taps.
- [Glass effects slow down scrolling on the phone] → Test early on the owner's phone, and replace blur with plain translucent color where needed.
- [Preselected tags are wrong] → The source is shown before saving and can be edited later.
- [App balance differs from the real one] → The owner adds the missed entry. Version 1 has no separate balance correction.
- [No automatic backups on the free tier] → Complete export, plus a tested restore script.
- [Supabase pauses free projects after a week without activity] → Regular use should prevent it. The setup guide explains how to resume.
- [The MCP key leaks] → It exposes history but cannot change it. The setup guide explains how to replace it.
- [The phone is lost before syncing] → Waiting entries are lost. The waiting count is always visible.
- [Google tightens installs outside the Play Store in 2027] → Use a free hobbyist account if available, or install by USB.
- [App and server calculate differently offline] → Both run the same set of test cases.

## Migration Plan

1. Create the Supabase project, apply the migrations, create the owner account and turn off sign-ups.
2. Deploy the app and use it before the MCP server exists.
3. Deploy the MCP function, set its key and add the connector on the Claude website.

To roll back, install the previous APK or redeploy the previous function. Export data before any database migration that changes existing records.
