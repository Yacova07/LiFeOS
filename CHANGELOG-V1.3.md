# LifeOS Max V1.3 — Customizable Foundation

## Added
- Persisted appearance preferences: dark/light mode, comfortable/compact density, and soft/rounded/sharp component corners.
- Appearance preferences are stored in the existing local data record and restored on app startup.
- Settings now exposes appearance controls alongside the existing accent and brand customization.
- Backup import accepts appearance preferences while retaining defaults for older backups.

## Compatibility and safety
- Existing storage key is unchanged.
- Existing V1.2.1 data without an `appearance` field migrates to dark mode, comfortable density, and rounded corners.
- No cloud service or remote data transfer was introduced.

## Verification
- ZIP integrity and source-level checks are performed for this delivery.
- Full production build must be run after dependencies are installed; it is not claimed as passing in this environment.
