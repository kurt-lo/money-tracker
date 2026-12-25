# Spec Delta

## Purpose

Lets the owner ask Claude questions about their money while preventing that connection from changing any record.

## ADDED Requirements

### Requirement: Secret key required
The MCP server SHALL accept requests only over HTTPS with the current secret key in a request header, and SHALL NOT accept the key in a URL.

#### Scenario: Missing or wrong key
- **WHEN** a request has no key or an incorrect key
- **THEN** it is refused with an unauthorized response and no financial data

#### Scenario: Replaced key
- **WHEN** the owner replaces the key
- **THEN** requests using the old key are refused

### Requirement: Read-only access
The connection used by the MCP server SHALL be unable to create, change or delete records, even if a tool contains a defect.

#### Scenario: Attempted write
- **WHEN** a write is attempted through the MCP server's database access
- **THEN** the database refuses it

### Requirement: Balances
Claude SHALL be able to get every account balance, total money and credit card debt.

#### Scenario: Ask for total money
- **WHEN** Claude requests balances
- **THEN** the amounts match those in the app for synced data

### Requirement: Transaction list
Claude SHALL be able to list transactions by date range, account, category and entry kind. Long lists SHALL be returned in pages that state whether more remain.

#### Scenario: Filtered list
- **WHEN** Claude requests Food expenses paid with GCash in December 2026
- **THEN** only matching transactions are returned

#### Scenario: Long list
- **WHEN** more transactions match than fit in one page
- **THEN** the response says more remain and how to request them

### Requirement: Spending summary and comparison
Claude SHALL be able to summarize spending for a period by category or account, and compare two periods, using the same period rules and totals as the app.

#### Scenario: Yesterday
- **WHEN** Claude requests spending for yesterday
- **THEN** the total matches Yesterday in the app and the response includes the exact date

### Requirement: Income lookup and trace
Claude SHALL be able to list incomes by type, amount and date, and trace where a specific income went.

#### Scenario: One match
- **WHEN** the owner asks where their 1,000 went and one income of 1,000 exists
- **THEN** Claude can find it and get its category totals, tagged expenses and amount left

#### Scenario: Several matches
- **WHEN** the owner asks about a December salary and two salaries are dated in December
- **THEN** both are returned with their dates so Claude can combine them or ask which one

### Requirement: Data freshness
Every response with financial data SHALL include when the phone last synced and state that later entries on the phone may be missing.

#### Scenario: Phone has been offline
- **WHEN** the phone last synced yesterday at 8:00 PM
- **THEN** the response includes that time
