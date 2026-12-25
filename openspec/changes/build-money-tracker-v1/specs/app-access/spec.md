# Spec Delta

## Purpose

Keeps the owner's financial records private while making the app feel login-free after its first setup.

## ADDED Requirements

### Requirement: One-time sign-in
The app SHALL require the owner to sign in on first use and SHALL keep them signed in across restarts, until they sign out or the session is revoked.

#### Scenario: First launch
- **WHEN** the app is opened with no saved session
- **THEN** it shows only the sign-in screen

#### Scenario: Later launch
- **WHEN** the owner reopens the app after signing in
- **THEN** it opens to Home without asking for credentials

#### Scenario: Later launch without a connection
- **WHEN** the signed-in owner opens the app offline
- **THEN** it opens to Home with the data stored on the phone

### Requirement: No public registration
The system SHALL reject every attempt to register a new account.

#### Scenario: Someone tries to register
- **WHEN** a registration request is sent using the app's public key
- **THEN** no account is created

### Requirement: Owner-only data access
The system SHALL deny reading and writing financial records to any app request that is not signed in as the owner.

#### Scenario: Request with only the public key
- **WHEN** a request without a signed-in session tries to read or write records
- **THEN** it returns no records and changes nothing

### Requirement: Sign-out protects unsynced entries
The app SHALL warn before signing out while entries are waiting to sync, and SHALL remove local financial data after sign-out.

#### Scenario: Sign-out with waiting entries
- **WHEN** the owner signs out with two unsynced entries
- **THEN** the app says two entries would be lost and asks for confirmation
