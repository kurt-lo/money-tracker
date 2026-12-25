# Spec Delta

## Purpose

Tracks where the owner's money is held and what is owed on credit cards, with a balance for every account.

## ADDED Requirements

### Requirement: Account types
The system SHALL let the owner create and rename accounts of type bank, e-wallet, cash or credit card. Managing accounts SHALL require a connection.

#### Scenario: Create an e-wallet
- **WHEN** the owner creates an e-wallet named GCash
- **THEN** it appears in the account list and can be used in new entries

### Requirement: Starting balances
The system SHALL accept a starting balance for each account. For bank, e-wallet and cash accounts, it SHALL be available as an income source named "Starting balance" but excluded from income totals.

#### Scenario: Existing money
- **WHEN** the owner creates a cash account with 1,000
- **THEN** its balance is 1,000, expenses can be tagged to its starting balance, and income totals do not change

#### Scenario: Existing card debt
- **WHEN** the owner creates a credit card with 2,500 already owed
- **THEN** card debt increases by 2,500 and spending totals do not change

### Requirement: Derived balances
The system SHALL calculate each account balance from its starting balance and entries.

#### Scenario: Income, transfer and expense
- **WHEN** BPI receives 15,000 income, 8,000 is transferred to GCash, and 5,000 is spent from GCash
- **THEN** BPI shows 7,000 and GCash shows 3,000

### Requirement: Total money and card debt
The system SHALL show the total of all bank, e-wallet and cash balances, and SHALL show credit card debt as a separate amount.

#### Scenario: Debt is separate
- **WHEN** non-card accounts total 11,240 and 2,500 is owed on a card
- **THEN** total money shows 11,240 and credit card debt shows 2,500

### Requirement: Archiving accounts
The system SHALL let the owner archive an account with a zero balance, keeping its history. It SHALL NOT delete an account that has entries.

#### Scenario: Archive a used account
- **WHEN** the owner archives an account with entries and a zero balance
- **THEN** it is hidden from new entries and its history stays visible

#### Scenario: Account still holds money
- **WHEN** the owner tries to archive an account with a balance other than zero
- **THEN** the app refuses and explains that the balance must be zero
