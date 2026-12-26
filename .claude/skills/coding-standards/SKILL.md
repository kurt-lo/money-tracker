---
name: coding-standards
description: The coding standard for Money Tracker. Use before writing, changing or reviewing any code in this project, including screens, components, database code, tests and scripts, and when implementing OpenSpec tasks.
---

# Coding standards

Match the code around you. When this file and the existing code disagree, say so instead of choosing silently. For Expo, also follow `mobile/AGENTS.md`.

## Where code goes

| Folder in `mobile/src` | Holds |
| --- | --- |
| `app/` | Screens only. One default export per file, because each file is a route. |
| `components/` | Shared interface parts and their helpers. Named exports. |
| `ledger/` | Records, money, dates and SQL. No React here, so it can be tested without a phone. |

- Screens and components never write SQL. They read with functions from `ledger/` and change records with `save()` from `useLedger()`.
- Look for an existing function or component first. `components/controls.tsx` has the buttons, rows, choices and text fields.

## Format

- 2 spaces, single quotes, semicolons, and a comma after the last item of a multi-line list.
- Aim for 100 characters a line, 120 at most.
- Import order: packages, then `@/components`, then `@/ledger`, each sorted by path, with a blank line between packages and our own code. Use `@/` for our own code in `app/` and `components/`, and `./` inside `ledger/`.
- File names are `kebab-case`. Components and types are `PascalCase`. Everything else is `camelCase`. Database columns are `snake_case`.
- Functions start with a verb: `listPaydays`, `createLabel`, `displayPesos`.

## TypeScript

- No `any` outside tests. Do not hide an error with `@ts-ignore` or an unexplained `as`.
- Use `type`, not `interface`.
- For something with several forms, use a union with a `kind`, like `EntryInput`.

## Comments

- Write short, plain sentences that say why, or state a rule that is easy to miss. Do not repeat what the code says.
- Put `/** ... */` above an exported function when its name does not say everything.
- No commented-out code, and no TODO without telling the owner.

## Money and dates

- Amounts are whole centavos. Never use decimals for money. Read typed text with `parsePesos` and show amounts with `displayPesos`.
- Dates are `YYYY-MM-DD` text in Philippine time. Use the functions in `ledger/dates.ts`.
- Calculate balances and totals from entries. Never store them.

## Database

- Never change a migration that has been released. Add a new one to the end of the list in `ledger/migrations.ts`.
- Pass values with `?`. Never join them into the SQL text.
- Put changes that belong together in one `transaction`.
- Refuse bad input with `fail('...')`. The owner sees that message as it is, so make it say what to do.
- If a table or column is added, add it to backups and keep every older backup format readable.

## Screens

- Style with NativeWind classes and the colors and `font-body*` fonts in `tailwind.config.js`. Use `style` only for values worked out while running.
- Anything that can be tapped is at least 44 high and has an `accessibilityRole`.
- Use short, plain words on screen. Say "label", never "category".
- Every list needs a message for when it is empty.
- Confirm with an `Alert` before deleting, archiving or replacing records.

## Tests

- Every rule in `ledger/` has a test. Every new thing the owner can do has a screen test that taps through it.
- Name a test after what the owner would notice: "changing only the label keeps the amount, account and tags".
- When a test fails, find out why. Do not loosen it just to make it pass.

## Before saying it is done

Run these in `mobile/` and report the real results:

```bash
npm run lint
npm run typecheck
npm test
```

Do not run the tests during an Android build. Together they overload the PC and tests time out.
