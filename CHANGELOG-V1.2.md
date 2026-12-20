# LifeOS Max V1.2 — Refactor & redesign foundation

- Set product direction to Premium Productivity, local-only/offline-first storage, and a premium visual redesign.
- Extracted shared persisted/domain interfaces into `src/domain/types.ts`.
- Kept the existing `lifeos_26_modern_ts_v1` local storage key for compatibility.
- Added a storage-status event and a visible warning when local persistence fails.
- Added a local-only indicator in the application header.
- Improved global typography, focus-visible treatment, selection, scrollbar styling, background depth, and reduced-motion support.
- Expanded the application frame for a more spacious responsive layout while retaining the existing feature structure.
- Added `docs/PRODUCT-TECH-SPEC-V1.2.md` with staged architecture, privacy boundaries, and acceptance criteria.

## Verification

- Standalone strict TypeScript check passed for domain types, persistence helpers, and habit engine.
- Full application build is not verified: dependency installation timed out in this environment, so Vite/React packages were unavailable for a production build.
