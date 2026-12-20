# LifeOS Max V1.4 — Unified Foundation

Dokumen spesifikasi utama: `docs/LIFEOS-MAX-MASTER-SPEC.md`.


Source code lengkap aplikasi **LifeOS Max**:
- **Hari Ini**: To-Do List, Habit Tracker + Streak, Deep Focus Pomodoro Timer
- **Keuangan**: Pemasukan/Pengeluaran, Budget Bulanan, Saving Goal, Grafik Pie & Export CSV
- **Rating**: Rating Aktivitas Harian (1–10), Mood, Tag, & Grafik Tren Area
- **Project**: Project Vault dengan Progress Bar, Status, Tags & Quick +10%
- **Tahunan**: Rekap Pencapaian Tahunan otomatis, Cashflow Bar Chart, Insight & Salin Laporan Markdown
- **Data**: Tersimpan lokal di `localStorage` + Backup/Restore JSON

## Cara Menjalankan di Komputer

1. Pastikan **Node.js** (versi 18+) sudah terpasang.
2. Buka terminal di folder hasil ekstrak ZIP ini:
   ```bash
   npm install
   npm run dev
   ```
3. Buka URL yang muncul di terminal (biasanya `http://localhost:5173`).

## Cara Build untuk Deploy (Web / Android / iOS)

- Build produksi:
  ```bash
  npm run build
  ```
- Untuk dijadikan **Android / iOS APK/IPA**, kamu bisa menambahkan **Capacitor**:
  ```bash
  npm install @capacitor/core @capacitor/cli
  npx cap init
  ```
- Untuk mengganti penyimpanan lokal ke database cloud (**Supabase PostgreSQL** / **Firebase Firestore**), cukup modifikasi fungsi `loadPersistedData()` dan `savePersistedData()` di `src/App.tsx`.

## Notifikasi Pengingat To-Do (Android & iOS)

Proyek ini sudah dilengkapi modul **`src/notifications.ts`** yang otomatis menjadwalkan notifikasi lokal sesuai tanggal & jam target setiap tugas (dan membatalkannya saat tugas selesai/dihapus).

Untuk mengaktifkannya di HP:
```bash
npm install
npm run build
npx cap sync android
```
Lalu buka **Pengaturan (⚙️) → Aktifkan Izin Notifikasi HP → Tes Notifikasi (3 Detik)** di aplikasi Android/iOS.


## V1.3 Customizable Appearance
V1.3 adds locally persisted theme mode (dark/light), layout density (comfortable/compact), and component corner style (soft/rounded/sharp). Older local records and backups remain supported through safe defaults. See `docs/PRODUCT-TECH-SPEC-V1.3.md`.
