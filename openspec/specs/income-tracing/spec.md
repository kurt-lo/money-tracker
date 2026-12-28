# income-tracing Specification

## Purpose

Connects each expense to the income that funded it, so the owner can see where a particular salary or other income went.

## Requirements

### Requirement: Tag independent of date and account
The system SHALL let an expense be tagged to any income with money left, regardless of the expense date or the account used.

#### Scenario: Older payday, different account
- **WHEN** a December 25 expense paid with GCash is tagged to a November 1 salary stored in BPI
- **THEN** the tag is accepted and appears in the trace of that salary

### Requirement: Preselected source
The app SHALL preselect the oldest income with money left for a new expense, show which income is selected, and let the owner change it before saving.

#### Scenario: Default source
- **WHEN** November 1 has 1,450 left, November 15 has 7,000 left, and the owner enters a 250 expense
- **THEN** November 1 is preselected and the app shows 1,200 left after this expense

#### Scenario: Owner changes the source
- **WHEN** the owner selects November 15 instead
- **THEN** the full expense is tagged to November 15

### Requirement: Split across incomes
The system SHALL let an expense be split across incomes, and the tagged amounts SHALL NOT exceed the expense amount. When the selected income has too little left, the app SHALL propose taking the rest from the next oldest income with money left.

#### Scenario: Income runs out
- **WHEN** November 1 has 200 left and the owner enters a 500 expense
- **THEN** the app proposes 200 from November 1 and 300 from the next income

### Requirement: No overspent income
The system SHALL NOT allow the amount tagged to an income to exceed that income's amount.

#### Scenario: Income reduced below its use
- **WHEN** the owner tries to change a 15,000 income with 13,800 tagged to 10,000
- **THEN** the change is refused and the app states that 13,800 is already used

### Requirement: Untagged spending
The system SHALL save an expense even when no income can cover it, mark the uncovered amount as untagged, and let the owner tag it later.

#### Scenario: Nothing left to use
- **WHEN** no income has money left and the owner records a 100 expense
- **THEN** the expense is saved and 100 is listed as untagged

#### Scenario: Deleting a used income
- **WHEN** the owner confirms deleting an income that has tagged expenses
- **THEN** the expenses remain and the amounts it covered become untagged

### Requirement: Income trace
The system SHALL show, for each income, its amount, the account it was stored in, the amount spent and left, totals by category, and the expenses tagged to it.

#### Scenario: Trace a salary
- **WHEN** the owner opens a 15,000 salary with 13,800 tagged to it
- **THEN** it shows 13,800 spent, 1,200 left, category totals that add up to 13,800, and the matching expenses

#### Scenario: Split expense in a trace
- **WHEN** a 500 expense has 200 tagged to the opened income
- **THEN** the trace counts 200 and shows that it is part of a 500 expense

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
