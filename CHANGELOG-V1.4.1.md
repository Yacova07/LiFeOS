# LifeOS Max V1.4.1 — Type-safe backup import

## Fixed
- Fixed TypeScript errors where `parsed.tasks` and `parsed.transactions` were optional because backup validation returned `Partial<LifeOSData>`.
- Added `ValidatedBackupData`: tasks and transactions are required after successful validation, while legacy optional fields remain optional.
- Strengthened runtime validation for required task and transaction fields before the import flow can access them.
- Preserved the existing local storage key and backward-compatible optional backup fields.

## Verification
- Type-level contract now matches the import flow: successful validation guarantees `tasks: Task[]` and `transactions: Transaction[]`.
- Full application build must still be run in the developer environment with installed dependencies.
