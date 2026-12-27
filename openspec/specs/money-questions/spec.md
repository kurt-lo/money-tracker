# money-questions Specification

## Purpose

Lets the owner ask about money that came in and what it paid for in their own words, without any record leaving the phone.

## Requirements

### Requirement: Ask about an income
The app SHALL accept a typed question in English, Filipino or a mix of both about an income or income label, and SHALL show the matching trace.

#### Scenario: One payday
- **WHEN** the owner asks "saan napunta sweldo ko nung Nov 1?" and one Salary is dated November 1
- **THEN** the app shows the trace of that salary, including what is left

#### Scenario: A whole label
- **WHEN** the owner asks "saan napunta lahat ng freelance ko?"
- **THEN** the app shows the totals of the label Freelance

### Requirement: Ask what paid for an expense
The app SHALL answer which incomes paid for an expense label, or for the expenses whose note matches a question.

#### Scenario: Tagged expense
- **WHEN** the owner asks "ano pinambayad ko sa Meralco?" and an expense with that note is tagged to Salary, Nov 1
- **THEN** the app shows the expense and Salary, Nov 1

#### Scenario: A whole expense label
- **WHEN** the owner asks "saan galing pinambili ko ng food?"
- **THEN** the app shows the total of the label Food and the amount each income paid

#### Scenario: Untagged expense
- **WHEN** the matching expense has no income
- **THEN** the app says it is not tagged to any income

### Requirement: Amounts come from records
Every amount, date and name in an answer SHALL come from the app's own records and calculations, never from text written by the AI model.

#### Scenario: Same numbers as Paydays
- **WHEN** an answer shows what is left of an income
- **THEN** the amount equals the one on the Paydays screen

### Requirement: Clear about what was understood
The app SHALL show how it understood a question, SHALL ask the owner to choose when several incomes match, and SHALL say so when nothing matches or the question is not supported.

#### Scenario: Several matches
- **WHEN** the owner asks about "yung bonus ko" and there are two Bonus incomes
- **THEN** the app lists both, and the label's total, to choose from

#### Scenario: Label on both sides
- **WHEN** a question could mean the income label Gift or the expense label Gift
- **THEN** the app asks which one the owner means

#### Scenario: Unsupported question
- **WHEN** the owner asks "kaya ko ba bumili ng phone?"
- **THEN** the app says it cannot answer that and shows examples of what it can

### Requirement: Questions change nothing
Asking a question SHALL NOT add, change or delete any record.

#### Scenario: Request to delete
- **WHEN** the owner types "delete my Nov 1 salary"
- **THEN** no record changes

### Requirement: Private and offline
Questions SHALL be answered on the phone without a connection, and the app SHALL NOT send questions or records anywhere.

#### Scenario: Airplane mode
- **WHEN** the owner asks a supported question in airplane mode
- **THEN** the app answers it

### Requirement: Optional model file
The app SHALL let the owner add the supported model file from the phone and remove it, SHALL refuse any other file, and SHALL keep every other feature working without it.

#### Scenario: No model yet
- **WHEN** the owner opens the question box without a model
- **THEN** the app explains which file to download and how to add it

#### Scenario: Wrong or incomplete file
- **WHEN** the owner picks another file or a partly downloaded one
- **THEN** the app refuses it and keeps any working model

#### Scenario: Remove the model
- **WHEN** the owner removes the model
- **THEN** its storage is freed and no record changes

### Requirement: Failures are contained
If the model cannot load or finish an answer, the app SHALL say so and SHALL let the owner cancel a question at any time. Records SHALL remain unchanged.

#### Scenario: Not enough memory
- **WHEN** the phone cannot load the model
- **THEN** the app says so, and the rest of the app keeps working
