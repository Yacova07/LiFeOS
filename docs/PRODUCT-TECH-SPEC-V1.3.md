# LifeOS Max V1.3 — Product & Technical Specification

## Product decisions
- Vision: Premium Productivity.
- Phase: architecture refactor and stabilization.
- Storage: local-only, offline-first; no cloud backend.
- Experience: user-customizable, preserving feature continuity and user data.

## Customization scope (first increment)
1. Accent palette: existing Indigo, Emerald, Coral, Ocean.
2. Theme mode: Dark and Light.
3. Layout density: Comfortable and Compact.
4. Corner style: Soft, Rounded, Sharp.
5. Brand: existing editable app name, suffix, icon, and logo.

## Persistence
Appearance preferences are stored in the existing `lifeos_26_modern_ts_v1` record under `appearance`. Old records without this property receive safe defaults. Backup import accepts the new property but remains compatible with old backup files.

## Architecture roadmap
- Phase 1: move domain types and pure business rules out of App.tsx.
- Phase 2: split Zustand state/actions into feature stores (tasks, habits, finance, notes, projects, yearly review).
- Phase 3: isolate persistence, backup validation, and migration.
- Phase 4: extract reusable UI primitives and theme tokens.
- Phase 5: add unit/component tests and verify web + Android builds.

## Non-goals
- No account system, cloud sync, analytics upload, or remote admin access.
- No destructive data migration.
- No broad feature expansion before core architecture and persistence are stable.
