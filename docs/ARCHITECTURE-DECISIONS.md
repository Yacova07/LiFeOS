# LifeOS Max — Architecture Decisions

## Product constraints
- Premium personal productivity application.
- Local-only and offline-first; no cloud backend or remote administrator access.
- Preserve existing storage key `lifeos_26_modern_ts_v1` and backward-compatible persisted field names.
- Customizable appearance must not change domain data or feature behavior.

## Refactoring strategy
1. Extract pure domain logic before moving UI components.
2. Keep feature boundaries explicit: tasks, habits, focus, finance, notes, ratings, projects, yearly review.
3. Move Zustand state into feature stores only after action contracts and persistence boundaries are documented.
4. Avoid broad rewrites. Each extraction must preserve behavior and include focused tests.
5. Keep shared UI components presentation-only; business rules belong in domain modules.

## Data safety
- Annual archive year options are derived from all persisted historical records, not just the current calendar year.
- Backup import must validate the complete payload before replacing active state.
- A failed write must not be reported as a successful save.
- Local storage is not encrypted by default. Sensitive-data encryption and app locking require a separate threat model and key-management design.

## Design system
- Use semantic design tokens for surface, text, border, accent, spacing, typography, and motion.
- Theme, accent, density, and corner preferences are user settings persisted locally.
- Respect reduced-motion preferences and keyboard focus visibility.
- Preserve the established LifeOS identity while improving hierarchy, legibility, and responsive behavior.

## Current modularization checkpoint
- `domain/formatters.ts`: shared date and number presentation helpers.
- `domain/yearArchive.ts`: pure annual archive year aggregation.
- `domain/types.ts`: shared persisted/domain contracts.
- `domain/backupValidation.ts`: backup payload validation.
- `tests/domain-smoke.test.ts`: lightweight domain regression checks.

## Verification policy
A source archive being generated is not equivalent to a production-ready build. Report separately: type checks, unit/smoke tests, production build, and physical-device tests.
