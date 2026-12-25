# Spec Delta

## Purpose

Lets the owner log money the moment it moves, even with no signal, without losing or duplicating entries.

## ADDED Requirements

### Requirement: Add entries offline
The app SHALL let the owner add income, expenses and transfers without a connection, and SHALL keep them across app restarts.

#### Scenario: Pay a fare with no signal
- **WHEN** the owner saves a 20 expense offline and restarts the app
- **THEN** the entry is still there, and the cash balance and income source each show 20 less

### Requirement: View stored data offline
The app SHALL show accounts, balances, incomes, categories and recent history from the last sync, combined with entries waiting to sync.

#### Scenario: Open with no signal
- **WHEN** the owner opens the app offline after an earlier sync
- **THEN** Home shows balances that include the waiting entries

### Requirement: Automatic sync
The app SHALL send waiting entries when the app is open and a connection is available, without the owner doing anything.

#### Scenario: Signal returns
- **WHEN** the connection returns while the app is open with two entries waiting
- **THEN** both are sent and the waiting indicator disappears

### Requirement: No duplicates or partial entries
The system SHALL store each entry exactly once, and SHALL save an entry together with its tags and fee or not at all.

#### Scenario: Connection drops after sending
- **WHEN** an entry was stored but the confirmation never reached the phone, and the app sends it again
- **THEN** only one copy exists

### Requirement: Visible sync state
The app SHALL mark entries that have not synced and show how many are waiting.

#### Scenario: Entries waiting
- **WHEN** two entries have not synced
- **THEN** the app shows that two are waiting and marks each one in History

### Requirement: Rejected entries are kept
The app SHALL keep an entry that the server rejects, explain the problem, and let the owner correct or discard it, while other entries continue to sync.

#### Scenario: Server rejects one entry
- **WHEN** one of three waiting entries is rejected
- **THEN** the other two sync and the rejected one is shown with its reason
