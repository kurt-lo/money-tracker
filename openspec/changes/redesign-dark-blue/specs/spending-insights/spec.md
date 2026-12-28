# Spec Delta

## ADDED Requirements

### Requirement: Filter panel
History SHALL open its filters in a panel over the list, SHALL keep the chosen filters when the panel closes, and SHALL show which filters are active while it is closed.

#### Scenario: Choose filters
- **WHEN** the owner chooses Last week and Food, then taps Show entries
- **THEN** the panel closes, only Food from last week is listed, and both filters are shown above the list

#### Scenario: Close with the phone's back button
- **WHEN** the panel is open and the owner goes back
- **THEN** only the panel closes and the owner is still in History

#### Scenario: Clear filters
- **WHEN** the owner taps Clear in the panel
- **THEN** the date, account and label filters are removed and the search text stays
