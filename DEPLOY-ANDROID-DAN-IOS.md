# Panduan Deploy 1 Paket — Android (APK) & iOS (iPhone)

Semua fitur sudah tergabung dalam proyek ini:
- Kustomisasi Logo & Nama langsung di menu Pengaturan (tanpa coding)
- Tab **Catatan** (Ide, Cerita, Jurnal, Lainnya + Pin)
- **Catatan Opsional** saat menyelesaikan To-Do List
- Notifikasi HP prioritas tinggi (suara nada dering + getar ikut mode HP)
- Suara nada dering khusus **Nilote Horizon** (`nilote_chime.wav`)
- Ikon notifikasi bintang (`ic_stat_nilote.xml`, bukan huruf `i`)
- Export JSON & CSV native lewat Share Sheet HP (`@capacitor/filesystem` + `@capacitor/share`)

## A. Build APK Android (Windows PowerShell + Android Studio)

1. Ekstrak ZIP ini ke `D:\lifeos-max` (atau timpa folder `src\`, `public\`, `package.json`, `index.html`).
2. Jalankan di PowerShell:
   ```powershell
   cd D:\lifeos-max
   npm install
   npm run build
   npx cap sync android
   ```
   *(Jika folder `android` belum pernah dibuat: jalankan `npx cap init "Nilote Max" "com.nilote.max" --web-dir=dist` lalu `npx cap add android`.)*
3. Salin 2 aset notifikasi ke folder Android:
   - `android-assets\drawable\ic_stat_nilote.xml` → `android\app\src\main\res\drawable\ic_stat_nilote.xml`
   - `android-assets\raw\nilote_chime.wav` → `android\app\src\main\res\raw\nilote_chime.wav`
   *(Buat folder `drawable` dan `raw` jika belum ada.)*
4. Sinkron ulang lalu buka Android Studio:
   ```powershell
   npx cap sync android
   npx cap open android
   ```
5. Di Android Studio: **Build → Generate App Bundles or APKs → Generate APKs**.
6. Ambil APK di `android\app\build\outputs\apk\debug\app-debug.apk`, kirim & install ke HP Android!

## B. Deploy ke iOS / iPhone

> Catatan penting: iPhone **tidak memakai file `.apk`**. Format `.apk` hanya untuk Android; iPhone menggunakan **PWA** atau **`.ipa`** (via Mac/Xcode).

### Jalur 1 — Paling Cepat dari Windows (Gratis, 1 Menit)
1. Setelah `npm run build`, tarik folder `dist` ke https://app.netlify.com/drop
2. Buka link HTTPS yang muncul di **Safari iPhone**
3. Ketuk **Share → Add to Home Screen** (otomatis memakai `public/manifest.json`!).

### Jalur 2 — Native `.ipa` / App Store (Butuh Mac atau Cloud Build)
Di macOS (atau layanan cloud build seperti Codemagic):
```bash
npm install @capacitor/ios@6
npx cap add ios
npx cap sync ios
npx cap open ios
```
