# LifeOS Max — Product & Technical Specification V1.2

## Product direction

- **Positioning:** Premium Productivity — a focused personal operating system for tasks, habits, focus, finance, notes, projects, and reflection.
- **Phase 1:** Refactor and stabilize the existing application before expanding features.
- **Persistence:** Local-only and offline-first. The app must not require an account, remote database, analytics endpoint, or cloud sync to function.
- **Design:** Redesign the interface into a calmer, more intentional premium experience while retaining the recognizable LifeOS identity, existing feature set, and user data.

## Privacy and data ownership

1. User records remain on the user's device using browser/device storage.
2. No developer/admin remote data access is provided by the architecture.
3. Backup and restore are user-initiated file operations.
4. Local storage is not inherently encrypted. Sensitive-data encryption and an app lock are separate security milestones and must not be advertised as implemented until shipped and tested.
5. Storage failures must be surfaced to the user; the UI must not imply a change was saved when persistence failed.

## Architecture target

```text
src/
  app/                 # App shell, routing/tab composition, global providers
  components/          # Shared UI primitives and feature-independent components
  features/
    tasks/
    habits/
    focus/
    finance/
    notes/
    projects/
    review/
  domain/              # Types and pure business rules/selectors
  stores/              # Zustand feature stores and persistence orchestration
  services/            # Local persistence, import/export, notifications
  styles/              # Tokens and global styles
```

The migration is incremental. Keep `lifeos_26_modern_ts_v1` as the existing storage key and preserve persisted field names until an explicit, tested migration is introduced.

## Delivery stages

### Stage 1 — Refactor foundation (current)
- Extract shared domain types from the monolithic App component.
- Centralize local persistence helpers and surface write failures.
- Keep the existing local storage key and support legacy habit records.
- Improve global visual foundations, responsive spacing, focus visibility, scroll behavior, and reduced-motion support.
- Preserve existing features and avoid destructive data migrations.

### Stage 2 — Feature/domain extraction
- Move task, habit, finance, project, note, and review logic into feature modules.
- Split the Zustand store by feature or compose feature slices.
- Extract pure selectors/calculations from JSX.
- Keep side effects (notifications, file operations) outside domain logic.

### Stage 3 — Data integrity and privacy
- Add runtime schema validation for backup imports.
- Add backup schema versioning and migration tests.
- Add explicit export/restore confirmation and storage health details.
- Evaluate encrypted backup and local app lock; document threat model and recovery behavior.

### Stage 4 — Premium redesign
- Establish design tokens for color, type, spacing, radius, elevation, and motion.
- Redesign navigation, dashboard hierarchy, empty states, forms, and responsive layouts.
- Maintain accessible contrast, keyboard focus, touch targets, and reduced-motion behavior.
- Avoid adding visual complexity that competes with core productivity workflows.

### Stage 5 — Quality gates
- Unit tests for domain rules and persistence migrations.
- Component tests for critical forms and task/habit workflows.
- End-to-end smoke tests for create/edit/complete/export/import flows.
- Run production build and Android device validation before release.

## Acceptance criteria

- Existing user data remains readable without changing the storage key.
- The app remains usable offline after initial installation/load.
- Storage failures are visible and actionable.
- Domain calculations can be tested without rendering React components.
- A redesign does not remove existing capabilities without a documented product decision.
- No build/test success is claimed until dependencies install and the checks run successfully.
