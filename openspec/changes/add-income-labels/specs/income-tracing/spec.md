# Spec Delta

## ADDED Requirements

### Requirement: Income label totals
The system SHALL show, for each income label, the total that came in, the amounts spent and left, totals by category, and the incomes that have the label.

#### Scenario: Several incomes with one label
- **WHEN** the owner opens Freelance, which has incomes of 1,000 with 460 spent and 2,000 with 500 spent
- **THEN** it shows 3,000 in, 960 spent, 2,040 left, category totals that add up to 960, and both incomes

#### Scenario: Label with no income
- **WHEN** the owner opens a label that no income uses
- **THEN** the app says no money has come in with that label

### Requirement: Expense label sources
The system SHALL show, for each expense label, the total spent, the amount paid by each income, any untagged amount, and the expenses that have the label.

#### Scenario: Paid by two incomes
- **WHEN** the owner opens Food, which has 3,000 paid by Salary, Nov 1, 1,600 by Freelance, Dec 10, and 100 untagged
- **THEN** it shows 4,700 spent, those three amounts, and the Food expenses

#### Scenario: Label with no expense
- **WHEN** the owner opens an expense label that no expense uses
- **THEN** the app says nothing has been spent with that label

### Requirement: Distinguishable incomes
The app SHALL show an income's note with its label and date wherever the owner views or chooses an income.

#### Scenario: Two gifts on one day
- **WHEN** two Gift incomes dated December 25 have the notes "Tita" and "Ninong"
- **THEN** the list of paydays and the list of sources show which is which
