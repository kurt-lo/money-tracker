# Spec Delta

## Purpose

Gives the owner their own copy of every record, so losing the hosted database does not mean losing their history.

## ADDED Requirements

### Requirement: Complete download
The app SHALL export all accounts, categories, entries and income tags to one file that contains enough to rebuild every balance and trace.

#### Scenario: Rebuild from an export
- **WHEN** an export is loaded into an empty copy of the database
- **THEN** every account balance and income remainder matches the original

### Requirement: Spreadsheet download
The app SHALL also export entries as a CSV file that opens in a spreadsheet.

#### Scenario: Notes with commas
- **WHEN** an entry note contains a comma, a quote or a line break
- **THEN** the note stays in one cell

#### Scenario: Notes that look like formulas
- **WHEN** an entry note begins with "="
- **THEN** the spreadsheet shows it as text and does not run it

### Requirement: Export covers unsynced entries
The app SHALL sync waiting entries before exporting, and SHALL NOT present an export as complete if any remain unsynced.

#### Scenario: Export without a connection
- **WHEN** the owner requests an export offline
- **THEN** the app explains that a complete export needs a connection
