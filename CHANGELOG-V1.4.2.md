# LifeOS Max V1.4.2 — Unified Orbit Brand Logo & Notification Engine v4

## Upgraded
- Replaced the default `<Sparkles />` header icon in `src/App.tsx` with a custom, original inline SVG **`LifeOSLogoMark`** (Orbit & Ascending Blade — 100% distinct from Gemini's star).
- Added **`public/favicon.svg`** and linked `icon` + `apple-touch-icon` in `index.html` so browser tabs, Vercel, and Home Screen share the unified LifeOS Max brand mark.
- Polished **`android-assets/drawable/ic_stat_lifeos.xml`** within Android's 24x24dp safe area with bolder monochrome stroke weights for crisp status-bar visibility.
- Upgraded **`src/notifications.ts`** to **channel v4 (`lifeos_reminders_sound_v4`)** with automatic cleanup of older channels, ensuring Android 8+ creates a fresh high-priority channel bound to `lifeos_chime.wav`.
- Added **`syncAllTaskReminders(tasks)`** and an upgraded **Notifikasi & Nada Dering** control panel inside Settings (permission, 3s sound/banner test with web chime fallback, and one-tap reminder resync).
- Preserved all v1.4.1 domain modules, `ValidatedBackupData`, and smoke tests untouched.
