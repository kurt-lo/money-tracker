# Spec Delta

## Purpose

Makes every feature easy to reach, read and recognize on the owner's phone, in one consistent look.

## ADDED Requirements

### Requirement: One dark look
Every screen SHALL use the same dark colors, buttons and lists, whether the phone is set to light or dark mode.

#### Scenario: Phone in light mode
- **WHEN** the phone is set to light mode and the owner opens any screen
- **THEN** the screen is dark and all its text is readable

### Requirement: Readable text
Text SHALL have a contrast of at least 4.5 to 1 with what is behind it, and SHALL stay readable and usable when the phone's text size is larger.

#### Scenario: Text on a button
- **WHEN** a button has a gradient
- **THEN** its text has a contrast of at least 4.5 to 1 with every color in the gradient

#### Scenario: Larger text
- **WHEN** the phone's text size is set to 1.3 times normal
- **THEN** no amount is cut off and every button can still be reached

### Requirement: Main actions stay reachable
Save SHALL stay visible while the owner scrolls the entry form. The menu bar SHALL NOT cover the last item on a screen once it is scrolled to the end.

#### Scenario: Save without scrolling
- **WHEN** the owner opens Add entry
- **THEN** Save is visible without scrolling

#### Scenario: Typing a note
- **WHEN** the owner types a note with the keyboard open
- **THEN** the note being typed is visible, and Save can be reached without losing it

### Requirement: Accounts, labels and backup from Home
Home SHALL have a menu button at the top that opens accounts, labels and backup.

#### Scenario: Open from Home
- **WHEN** the owner taps the menu button on Home
- **THEN** accounts and labels are shown, with a way to open Backup and restore

### Requirement: Recognizable entries
Lists of entries SHALL show an icon for each expense label, and SHALL make income, expenses and transfers look different. The difference SHALL also be clear without color.

#### Scenario: Three kinds of entries
- **WHEN** History lists an expense, an income and a transfer
- **THEN** each has its own icon, income has a plus sign, and the transfer says it is not spending

#### Scenario: Own label
- **WHEN** an expense has the owner's own label Health
- **THEN** its icon is the letter H and the word Health is shown with it

### Requirement: Usable with a screen reader
Every button that shows only an icon SHALL have a spoken name, and selected tabs and choices SHALL be announced as selected.

#### Scenario: Icon button
- **WHEN** a screen reader reaches the filter button in History
- **THEN** it says Filters and which filters are active
