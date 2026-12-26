# Design

## Context

`entries.income_type` allows only `salary`, `bonus`, `extra` and `starting_balance`, and a check on the `entries` table enforces it. SQLite cannot change a check without rebuilding the table, which holds all records and is referenced by `allocations`. Categories already have add, rename and archive rules that labels can follow.

## Goals / Non-Goals

**Goals:**

- Keep every existing record unchanged during the update
- One function that turns an income into its display name, used by every screen, the search and the CSV file

**Non-Goals:**

- Renaming or archiving Salary, Bonus and Extra
- Colors or icons for labels

## Decisions

### Own labels are a table, and entries get an optional link to it

A second migration adds `income_labels` (`id`, `name`, `name_key`, `archived_at`, `created_at`) and `entries.label_id`. An income with an own label is stored as `income_type = 'extra'` plus its `label_id`. Triggers refuse a label on anything else.

- **Rebuild `entries` without the fixed types:** cleaner, but it copies every record and recreates its triggers and views, for no visible gain.
- **Store the label as text in the note:** rejected because "freelance" and "raket" would be counted apart, and renaming would mean editing notes.

### Built-in labels stay in code

Salary, Bonus, Extra and "Starting balance" are not rows in the table. Creating or renaming a label checks its name against them as well as against other active labels, using `comparable`.

### Backup format 2, with format 1 still readable

Format 2 adds the labels and the `label_id` column. A format 1 file is read as having no labels, then goes through the same check in a temporary database. A real backup file made by version 1.0.0 is kept as a test case.

### Label totals come from the payday query

`listPaydays` already returns each income with its spending by category. A label's screen adds those up, so it cannot disagree with Paydays.

## Risks / Trade-offs

- [The update damages records] → It only adds a table and an empty column, in one transaction. A test runs it on a version 1 database and compares every balance and remainder. The owner makes a backup first.
- [The owner needs the previous app version] → It refuses a newer database and newer backups. Keep a backup made before the update.
- [The income form gets crowded] → Labels wrap onto more lines, and archived labels are hidden.

## Migration Plan

1. Make a backup with the current version.
2. Install the new version over it. The database updates when the app opens.
3. To roll back, uninstall, install the previous APK and restore the backup from step 1.
