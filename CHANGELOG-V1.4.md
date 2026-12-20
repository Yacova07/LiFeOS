# LifeOS Max V1.4 — Unified Foundation

## Consolidated
- Unified the previously discussed Premium Productivity, refactor-first, local-only, annual archive, and customizable-design decisions into `docs/LIFEOS-MAX-MASTER-SPEC.md`.
- Defined explicit privacy limitations of browser localStorage and prohibited claims that local storage is encrypted.
- Defined compatibility rules: preserve `lifeos_26_modern_ts_v1`, prefer additive migrations, and never remove records on year change.

## Source changes
- Added `src/domain/backupValidation.ts` to validate backup root shape, required sections, critical task and transaction fields, and optional section types.
- Updated JSON backup import to reject invalid input with a useful reason before applying data to the store.

## Verification limitations
- Full `npm run build` is not claimed unless dependencies can be installed and the command succeeds.
- Web and Android runtime/device verification remain release gates.

## Engineering continuation — modular domain extraction

- Extracted shared date, currency, compact-number, and rating-label formatters from `App.tsx` into `src/domain/formatters.ts`.
- Extracted annual archive year collection into `src/domain/yearArchive.ts` and wired the yearly selector to the domain function.
- Added `tests/domain-smoke.test.ts` with seven assertions covering historical year retention, ordering, and formatter behavior.
- Verified the standalone domain TypeScript check and executed all seven smoke-test assertions successfully.
- Full application build remains unverified until dependencies are installed and the complete Vite/TypeScript build can run.
