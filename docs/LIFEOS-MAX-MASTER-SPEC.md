# LifeOS Max — Master Product & Engineering Specification

**Baseline release:** V1.4 Unified Foundation  
**Product direction:** Premium Productivity  
**Engineering phase:** Refactor, stabilization, and data safety  
**Persistence:** Local-only / offline-first  
**Experience:** User-customizable, responsive, accessible

## 1. Product vision

LifeOS Max is a personal productivity workspace that brings tasks, habits, focus sessions, finance, notes, ratings, projects, milestones, and yearly reflection into one coherent application. Premium means reliable, calm, fast, consistent, accessible, and thoughtfully customizable—not simply more features or decoration.

## 2. Decisions consolidated from the project discussion

- Keep the Premium Productivity direction; avoid expanding into an unfocused “everything app”.
- Refactor and stabilize before broad feature expansion.
- Keep the primary data store on the user's device. No cloud account, cloud sync, remote admin, or analytics upload is in scope.
- Preserve the established LifeOS visual identity while making appearance customizable.
- Preserve existing data and the storage key `lifeos_26_modern_ts_v1` across compatible upgrades.
- Keep historical records accessible. A calendar-year change must never delete or hide archived records.
- Treat backup import as untrusted input and validate it before changing application state.

## 3. Functional scope

### Core productivity
- Tasks with category, priority, date/time, completion, and completion notes.
- Habits with completion history and date-based streak calculation.
- Focus timer based on an absolute deadline so background throttling does not cause timer drift.
- Notes, ratings, projects, milestones, and yearly reflection.
- Finance transactions, monthly budget, saving goal, and reporting.

### Annual archive
- Year selector must include years found in tasks, transactions, ratings, habit completion dates, projects, milestones, and yearly notes.
- Changing the selected year changes the report/filter only; it must not delete, rewrite, or migrate records.
- Keep prior years available even when the current year changes.
- Any future retention or deletion feature must be explicit, user-confirmed, and preceded by backup guidance.

### Customization
- Accent palette: Indigo, Emerald, Coral, Ocean.
- Theme: Dark and Light.
- Density: Comfortable and Compact.
- Corner style: Soft, Rounded, Sharp.
- Existing app branding controls remain supported.
- Preferences persist locally and old records without preferences receive safe defaults.

## 4. Privacy and local data model

- Existing local persistence remains the primary source of truth.
- No data is sent to a developer-controlled server by this architecture.
- `localStorage` is not encrypted. It protects against routine remote server access by omission, but not against someone with access to the same browser profile/device or script execution in the same origin.
- Do not describe local-only storage as encrypted or absolutely private.
- Security roadmap: evaluate encrypted export/backup and an app lock. Do not invent client-side encryption without a reviewed key-management and recovery design.
- Storage write failures must be visible to the user; never imply a save succeeded when it failed.

## 5. Data compatibility and migration

- Keep `lifeos_26_modern_ts_v1` until a separately reviewed migration is ready.
- Additive optional fields are preferred. Readers must provide safe defaults for older records.
- Do not clear or overwrite existing data as part of a visual redesign.
- Backup import must validate root shape, required arrays, critical task/transaction fields, and optional section types before applying changes.
- A failed import must leave current in-memory and persisted data unchanged.
- Provide backup/export before any future destructive migration.

## 6. Target architecture

```text
src/
  app/                 # application bootstrap and composition
  components/
    ui/                # buttons, fields, cards, dialogs, feedback
    layout/            # app shell, navigation, responsive layout
  features/
    tasks/ habits/ focus/ finance/ notes/ ratings/ projects/ yearly/
  domain/              # types and pure business rules
  stores/              # feature-oriented Zustand stores
  services/            # persistence, backup, notifications, export
  styles/              # design tokens, themes, responsive rules
```

Refactor incrementally. Keep behavior and persisted field names stable while moving one feature at a time. Avoid a big-bang rewrite.

## 7. Premium UI/UX quality bar

- Responsive layouts: mobile-first, tablet, and desktop.
- Clear hierarchy, readable typography, consistent spacing, and restrained color usage.
- Design tokens for color, surfaces, spacing, radius, elevation, and motion.
- Customization controls must preview changes immediately and persist them.
- Accessible focus states, semantic controls, sufficient contrast, and reduced-motion support.
- Empty states should explain the next useful action; charts should explain zero/no-data states.
- Destructive actions require confirmation and clear consequences.
- Preserve familiar navigation and feature discoverability while improving consistency.

## 8. Engineering and verification gates

1. Domain logic is pure and independently testable.
2. Persistence and import/export are isolated from UI components.
3. Feature stores own feature state/actions; UI does not duplicate business rules.
4. Add unit tests for date/streak logic, annual archive, finance calculations, and backup validation.
5. Add component tests for forms, customization, empty states, and destructive confirmations.
6. Run `npm run build` successfully before declaring a release build-ready.
7. Verify web storage, reload persistence, backup/restore, and offline behavior.
8. Verify Android behavior on a real device, including notifications and app lifecycle.

## 9. Delivery phases

### Phase A — Unified foundation
- Consolidate product decisions and documentation.
- Preserve legacy storage compatibility.
- Validate backup structure before import.
- Preserve annual archive navigation.
- Keep customizable appearance preferences local.

### Phase B — Domain and state refactor
- Extract task, finance, habit, focus, and yearly domain functions.
- Split Zustand state/actions into feature stores or slices.
- Add migration and persistence tests.

### Phase C — Design system and UX
- Build reusable UI primitives and design tokens.
- Apply consistent responsive patterns across modules.
- Improve accessibility, feedback, empty states, and error states.

### Phase D — Quality and release
- Add unit/component/e2e coverage.
- Validate production web build.
- Test Android packaging, local data, and notifications.
- Publish release notes and a tested upgrade/backup procedure.

## 10. Definition of done

A release is not complete merely because the ZIP exists. It is complete when the build passes, critical tests pass, old data remains readable, annual archives remain reachable, backup import is validated, customization survives reload, and web/Android behavior has been verified at the level claimed in release notes.
