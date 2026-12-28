# Spec Delta

## ADDED Requirements

### Requirement: Earlier backups
The app SHALL restore backups made by earlier released versions of the app.

#### Scenario: Backup made before labels
- **WHEN** the owner restores a backup made before income labels existed
- **THEN** every balance, income remainder and trace matches the original, and each income is Salary, Bonus, Extra or a starting balance as before

## MODIFIED Requirements

### Requirement: Complete backup
The app SHALL export all accounts, categories, income labels, entries and income tags to one file that the owner can save or share outside the app, without a connection.

#### Scenario: Create a backup
- **WHEN** the owner creates a backup in airplane mode
- **THEN** the app produces one complete file and lets the owner choose where to save or share it

#### Scenario: Labels are kept
- **WHEN** a backup with active and archived labels is restored
- **THEN** the labels and the incomes that use them match the original

### Requirement: Spreadsheet download
The app SHALL also export entries as a CSV file that opens in a spreadsheet, including the label of each income.

#### Scenario: Own label
- **WHEN** an income has the label Freelance
- **THEN** its row shows Freelance

#### Scenario: Notes with commas
- **WHEN** an entry note contains a comma, a quote or a line break
- **THEN** the note stays in one cell

#### Scenario: Notes that look like formulas
- **WHEN** an entry note begins with "="
- **THEN** the spreadsheet shows it as text and does not run it
