# Spec Delta

## Purpose

Records the income, expenses and transfers that every balance, total and trace is calculated from.

## ADDED Requirements

### Requirement: Peso amounts
The system SHALL record amounts in Philippine pesos, greater than zero and with at most two decimal places, without rounding errors.

#### Scenario: Centavos add up
- **WHEN** entries of 0.10 and 0.20 are totaled
- **THEN** the total is exactly 0.30

#### Scenario: Zero amount
- **WHEN** the owner tries to save an amount of 0
- **THEN** the entry is not saved and the app asks for an amount

### Requirement: Income entries
The system SHALL record income with an amount, a type of Salary, Bonus or Extra, the bank, e-wallet or cash account it was stored in, a date and an optional note.

#### Scenario: Record a salary
- **WHEN** the owner records a 15,000 Salary dated November 1 and stored in BPI
- **THEN** BPI increases by 15,000 and "Salary, Nov 1" becomes available as a source

### Requirement: Expense entries
The system SHALL record expenses with an amount, category, account paid with, date, optional note and the income they came from.

#### Scenario: Record an expense from an older payday
- **WHEN** the owner records 5,000 for Bills on December 25, paid with GCash, from the November 1 salary
- **THEN** GCash decreases by 5,000, December 25 spending increases by 5,000, and the November 1 salary has 5,000 less left

### Requirement: Transfers
The system SHALL record transfers between two different accounts and SHALL exclude them from income and spending totals.

#### Scenario: Move money
- **WHEN** the owner transfers 8,000 from BPI to GCash
- **THEN** both balances change by 8,000, and total money, spending and unspent income do not change

### Requirement: Transfer fees
The system SHALL let a transfer include a fee, recorded as spending from the sending account in category Other and tagged to an income.

#### Scenario: Transfer with a fee
- **WHEN** the owner transfers 1,000 with a fee of 15
- **THEN** the sender decreases by 1,015, the receiver increases by 1,000, and spending increases by 15

### Requirement: Credit card purchases and payments
The system SHALL count a card purchase as spending on the purchase date, and SHALL record a card payment as a transfer.

#### Scenario: Buy and pay later
- **WHEN** the owner buys groceries for 480 by card and later pays 480 from BPI to the card
- **THEN** spending increases by 480 once, on the purchase date, and the payment only reduces BPI and the card debt

### Requirement: Categories
The system SHALL provide Food, Fare, Bills and Other, and SHALL let the owner add, rename and archive their own categories while connected.

#### Scenario: Add a category
- **WHEN** the owner adds the category Health
- **THEN** it can be chosen for new expenses

#### Scenario: Archive a used category
- **WHEN** the owner archives a category that has expenses
- **THEN** it is hidden from new entries and past expenses keep it

### Requirement: Editing and deleting entries
The system SHALL let the owner edit and delete synced entries while connected, and SHALL update every affected balance and total. Deleting SHALL ask for confirmation.

#### Scenario: Correct an amount
- **WHEN** the owner changes a 250 expense to 200
- **THEN** its account, spending totals and income source all reflect 200

#### Scenario: Editing without a connection
- **WHEN** the owner tries to edit a synced entry offline
- **THEN** the app explains that editing needs a connection and changes nothing
