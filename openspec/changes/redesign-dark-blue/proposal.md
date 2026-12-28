# Proposal

## Why

The app works, but the owner wants a more modern look and easier screens. Some parts are also awkward today: Save and Note sit below the keypad, History filters push the list down, and "Accounts and labels" on Home can be hidden behind the menu bar.

## What Changes

- Replace the green glass look with the dark blue design in `design/images/dark-blue.png`, on every screen. There is one theme and no switch.
- **History:** one list with an icon for each entry instead of a box for each day. Filters slide up from the bottom.
- **Add and change entry:** Save stays at the bottom of the screen, Note joins the other details, and labels are icon buttons.
- **Paydays:** tabs for Money left, Used up and By label, with the total left on top.
- **Payday and label details:** the amount left on top, then where the money went.
- **Ask:** laid out like a chat, showing one question and its answer.
- **Home:** a menu button at the top opens accounts, labels and backup.
- The remaining screens (account, label, backup, untagged spending, adding the AI model) use the same buttons, lists and colors.

Not included: choosing colors or icons for own labels, a light theme, saved chat history, a new app icon, and new kinds of questions.

## Capabilities

### New Capabilities

- `app-interface`: How the owner moves around the app and reads it, including reachable actions, readable text and recognizable entries.

### Modified Capabilities

- `spending-insights`: Adds how History filters open, close and show what is active.
- `income-tracing`: Adds how incomes are grouped on Paydays.

## Impact

- **Code:** most files in `mobile/src/app` and `mobile/src/components`, `mobile/tailwind.config.js`, `mobile/app.json`, and the screen tests.
- **Records:** no change to the database, backups, spreadsheet, calculations or AI model. Version 1.3.0 installs over 1.2.0 and keeps all records.
- **Dependencies:** none added.
