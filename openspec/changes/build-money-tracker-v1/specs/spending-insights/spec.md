# Spec Delta

## Purpose

Answers how much was spent, on what and from which account, over the periods the owner cares about.

## ADDED Requirements

### Requirement: Spending periods
The app SHALL show spending for today, yesterday, this week, last week, this month, last month and a custom inclusive date range, using Philippine time and weeks that start on Monday.

#### Scenario: This week
- **WHEN** the owner selects This week on Friday, December 25, 2026
- **THEN** the period is December 21 to 27, 2026

#### Scenario: Phone set to another time zone
- **WHEN** it is 1:00 AM on December 25 in the Philippines and the phone uses a time zone where it is still December 24
- **THEN** Today means December 25

### Requirement: Breakdowns
The app SHALL total a period's spending by category and by account, and each breakdown SHALL add up to the period total.

#### Scenario: Category breakdown
- **WHEN** a week has 730 in Food, 100 in Other and 70 in Fare
- **THEN** the total is 900 and the three categories are shown with those amounts

### Requirement: History
The app SHALL list entries newest first, grouped by date, including income and transfers. Transfers SHALL be labeled as not counted in spending.

#### Scenario: Transfer in history
- **WHEN** a day has a 250 expense and a 2,000 transfer
- **THEN** both are listed and the day's spending is 250

### Requirement: Search and filters
The app SHALL search history by note, category, income type and account name, ignoring letter case, and SHALL filter it by period, account and category.

#### Scenario: Search a note
- **WHEN** the owner searches for "meralco"
- **THEN** entries with "Meralco" in the note are listed

#### Scenario: No match
- **WHEN** a search matches nothing
- **THEN** the app says nothing matched and offers to clear the search

#### Scenario: Searching older history offline
- **WHEN** the owner searches offline and older history is not stored on the phone
- **THEN** the app states that only recent entries were searched
