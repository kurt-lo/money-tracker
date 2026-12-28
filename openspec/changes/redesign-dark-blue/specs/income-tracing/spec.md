# Spec Delta

## ADDED Requirements

### Requirement: Paydays in groups
Paydays SHALL let the owner switch between incomes with money left, used up incomes, and totals by income label. It SHALL open on incomes with money left and show their combined amount left.

#### Scenario: Money left
- **WHEN** three incomes have 1,200, 7,000 and 870 left
- **THEN** Paydays opens with those three and shows 9,070 left

#### Scenario: Used up
- **WHEN** the owner switches to Used up
- **THEN** only incomes with nothing left are listed, newest first

#### Scenario: Empty group
- **WHEN** no income is used up and the owner switches to Used up
- **THEN** the app says that none is used up yet

#### Scenario: Untagged spending
- **WHEN** 330 of spending has no income
- **THEN** Paydays shows 330 as untagged spending in the Money left group, and tapping it lists those expenses
