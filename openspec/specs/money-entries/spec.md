# money-entries Specification

## Purpose

Records the income, expenses and transfers that every balance, total and trace is calculated from.

## Requirements

### Requirement: Peso amounts
The system SHALL record amounts in Philippine pesos, greater than zero and with at most two decimal places, without rounding errors.

#### Scenario: Centavos add up
- **WHEN** entries of 0.10 and 0.20 are totaled
- **THEN** the total is exactly 0.30

#### Scenario: Zero amount
- **WHEN** the owner tries to save an amount of 0
- **THEN** the entry is not saved and the app asks for an amount

### Requirement: Income entries
The system SHALL record income with an amount, one label, the bank, e-wallet or cash account it was stored in, a date and an optional note.

#### Scenario: Record a salary
- **WHEN** the owner records a 15,000 Salary dated November 1 and stored in BPI
- **THEN** BPI increases by 15,000 and "Salary, Nov 1" becomes available as a source

#### Scenario: Record income with an own label
- **WHEN** the owner records 1,000 with the label Freelance dated December 10
- **THEN** "Freelance, Dec 10" becomes available as a source

#### Scenario: Change the label of an existing income
- **WHEN** the owner changes an Extra income to Gift
- **THEN** its amount, account and the expenses tagged to it stay the same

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
The system SHALL provide Food, Fare, Bills and Other as expense labels, and SHALL let the owner add, rename and archive their own, including adding one from the expense form.

#### Scenario: Add a category
- **WHEN** the owner adds the expense label Health
- **THEN** it can be chosen for new expenses

#### Scenario: Add a label while recording an expense
- **WHEN** the owner adds the expense label Health from the expense form after typing an amount
- **THEN** Health is selected and the amount, account and source are still there

#### Scenario: Archive a used category
- **WHEN** the owner archives an expense label that has expenses
- **THEN** it is hidden from new entries and past expenses keep it

### Requirement: Editing and deleting entries
The system SHALL let the owner edit and delete entries, and SHALL update every affected balance and total. Deleting SHALL ask for confirmation.

#### Scenario: Correct an amount
- **WHEN** the owner changes a 250 expense to 200
- **THEN** its account, spending totals and income source all reflect 200

#### Scenario: Cancel a deletion
- **WHEN** the owner chooses to delete an entry and then cancels
- **THEN** nothing changes

### Requirement: Works without a connection
The app SHALL store all records on the phone, and SHALL let the owner add, edit, delete and view them without a connection or an account.

#### Scenario: Pay a fare with no signal
- **WHEN** the owner saves a 20 expense in airplane mode and restarts the app
- **THEN** the entry is still there, and the cash balance and income source each show 20 less

### Requirement: Complete saves
The system SHALL save an entry together with its income tags and fee, or change nothing. Saving the same new entry more than once SHALL store it once.

#### Scenario: Save fails partway
- **WHEN** a transfer is stored but saving its fee fails
- **THEN** neither is kept, all balances are unchanged and the app says the entry was not saved

#### Scenario: Save tapped twice
- **WHEN** the owner taps Save twice on one new expense
- **THEN** only one expense is stored

### Requirement: Income labels
The system SHALL provide the labels Salary, Bonus and Extra, and SHALL let the owner add, rename and archive their own. Active labels SHALL have different names, ignoring letter case.

#### Scenario: Add a label while recording income
- **WHEN** the owner adds the label Freelance from the income form after typing an amount
- **THEN** Freelance is selected and the amount is still there

#### Scenario: Name already used
- **WHEN** the owner adds "salary" or a name that another active label has
- **THEN** the label is refused and the app says the name is already used

#### Scenario: Archive a used label
- **WHEN** the owner archives a label that past incomes use
- **THEN** it can no longer be chosen for new income, and past incomes still show it

#### Scenario: Rename a label
- **WHEN** the owner renames Raket to Freelance
- **THEN** every income that had Raket shows Freelance

### Requirement: Separate income and expense labels
Income labels and expense labels SHALL be separate lists, and the app SHALL call both of them labels.

#### Scenario: Same name on both sides
- **WHEN** the owner has the income label Gift and adds the expense label Gift
- **THEN** both are kept, and their totals stay separate
