# Spec Delta

## MODIFIED Requirements

### Requirement: Search and filters
The app SHALL search history by note, category, income label and account name, ignoring letter case, and SHALL filter it by period, account and category.

#### Scenario: Search a note
- **WHEN** the owner searches for "meralco"
- **THEN** entries with "Meralco" in the note are listed

#### Scenario: Search a label
- **WHEN** the owner searches for "freelance"
- **THEN** incomes with the label Freelance are listed

#### Scenario: No match
- **WHEN** a search matches nothing
- **THEN** the app says nothing matched and offers to clear the search
