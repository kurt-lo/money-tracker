# Spec Delta

## ADDED Requirements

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

## MODIFIED Requirements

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
