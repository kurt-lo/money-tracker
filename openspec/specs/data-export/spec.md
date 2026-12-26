# data-export Specification

## Purpose

Gives the owner their own copy of every record, because the phone holds the only other copy.

## Requirements

### Requirement: Complete backup
The app SHALL export all accounts, categories, entries and income tags to one file that the owner can save or share outside the app, without a connection.

#### Scenario: Create a backup
- **WHEN** the owner creates a backup in airplane mode
- **THEN** the app produces one complete file and lets the owner choose where to save or share it

### Requirement: Restore a backup
The app SHALL restore a backup by replacing all records on the phone, after warning the owner and asking for confirmation.

#### Scenario: Restore on a new phone
- **WHEN** the owner restores a backup into a newly installed app
- **THEN** every account balance, income remainder and trace matches the original

#### Scenario: Restore over existing records
- **WHEN** the phone already has records and the owner chooses a backup
- **THEN** the app says those records will be replaced and changes nothing until the owner confirms

### Requirement: Invalid backups are refused
The app SHALL check a backup before replacing any record, and SHALL keep the existing records if the backup is damaged, incomplete or from an unsupported version.

#### Scenario: Damaged file
- **WHEN** the owner chooses a file that is damaged or is not a backup
- **THEN** the app explains that it cannot be restored and existing records are unchanged

### Requirement: Spreadsheet download
The app SHALL also export entries as a CSV file that opens in a spreadsheet.

#### Scenario: Notes with commas
- **WHEN** an entry note contains a comma, a quote or a line break
- **THEN** the note stays in one cell

#### Scenario: Notes that look like formulas
- **WHEN** an entry note begins with "="
- **THEN** the spreadsheet shows it as text and does not run it
