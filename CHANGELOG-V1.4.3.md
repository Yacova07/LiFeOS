# LifeOS Max V1.4.3 — Android Notification Sound Fix (Engine v5) & Auto Asset Sync

## Fixed
- **Root Cause #1 (Silent on ALL Android phones):** Previously, `createChannel` always passed `sound: 'lifeos_chime.wav'`. Whenever `res/raw/lifeos_chime.wav` was missing or unbundled (the same reason the icon fell back to the blue `i`), Android created a permanently silent channel.
- **Root Cause #2 (Redundant `sound` on Android schedule payload):** On Android 8+, sound belongs exclusively to `NotificationChannel`. Removed `sound` from Android `schedule()` calls (retained on iOS only).
- **Root Cause #3 (Manual asset copying):** Added `scripts/sync-android-assets.mjs` hooked directly into `npm run build` and `npm run sync:android` so `ic_stat_lifeos.xml` and `lifeos_chime.wav` are automatically copied into `android/app/src/main/res/` every build.

## Added
- **Dual-Channel Engine v5 (`lifeos_reminders_sys_v5` & `lifeos_reminders_chime_v5`):**
  - Default **`Suara Bawaan HP`** omits `sound` in `createChannel`, guaranteeing real notification ringtone audio across Samsung, Xiaomi, Oppo, Vivo, Realme, Infinix, and Pixel.
  - Optional **`LifeOS Chime`** uses `res/raw/lifeos_chime.wav` with in-app mode toggle right inside Settings.
