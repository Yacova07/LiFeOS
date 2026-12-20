# Changelog — LifeOS Max 1.1.0

## Engineering improvements
- Extracted local persistence read/write helpers into `src/persistence.ts`.
- Preserved the existing local storage key to protect existing user data.
- Added a date-based habit completion engine and backward-compatible legacy habit migration.
- Replaced decrement-only focus timer logic with timestamp/deadline-based remaining-time calculation.
- Prevented stale task reminders by cancelling the previous notification before rescheduling validation.

## Compatibility
- Existing local data is not intentionally deleted or reset.
- Existing UI styling and navigation are preserved.
- No cloud service, login, or external data transfer was introduced.
