# ANDROID_ARCHITECTURE — Okta Goes to Oxford

Aplikasi Android belajar IELTS yang **berjalan sepenuhnya offline**: semua materi,
soal, audio, dan progres ada di dalam HP. Tidak ada server, akun, atau login.

## 1. Keputusan arsitektur

| Keputusan | Pilihan | Alasan |
|---|---|---|
| Sumber data | **Offline penuh, tanpa backend** | Permintaan pemilik proyek: "buat 1 file di dalamnya tanpa server". APK bisa dipakai di mana saja tanpa internet, tanpa biaya server, tanpa data pribadi yang keluar dari HP. |
| Framework | **Capacitor 9 + Preact 11 + Vite 8 + Tailwind 4** | Konten pembelajaran dan logika penilaian sudah ditulis dalam TypeScript di aplikasi web; Capacitor memakainya ulang tanpa menulis ulang ke Kotlin/Flutter. Preact (≈4 KB) dipilih alih-alih React (≈45 KB) agar aplikasi terbuka cepat dan hemat memori. |
| Unity | Tidak dipakai | Unity menambah ±30–60 MB dan memakan RAM/baterai lebih besar tanpa kebutuhan 3D/game. |
| React Native / Flutter / Compose | Tidak dipakai | Butuh penulisan ulang seluruh UI dan logika; tidak memberi keuntungan berarti untuk aplikasi berbasis teks + audio ini. |
| Penyimpanan | `localStorage` (progres, JSON ±10–200 KB) + IndexedDB (rekaman Speaking) | Sinkron, cepat, tanpa dependensi. Rekaman (biner) di IndexedDB agar tidak membebani `localStorage`. |
| Navigasi | Router hash buatan sendiri (`src/lib/router.ts`) | ±1 KB, mendukung tombol Kembali Android dan pemulihan posisi scroll. |

### Yang tidak berlaku dari spesifikasi "backend"
Bagian master prompt tentang **login/logout, sinkronisasi server, API, token, CORS,
push notification server** sengaja **tidak diterapkan**, karena aplikasi ini tidak
memakai server (keputusan pemilik). Akibatnya:
- Tidak ada kredensial, kunci API, atau URL server di dalam APK.
- Tidak ada koneksi ke PostgreSQL atau server Next.js.
- Progres tidak tersinkron antar perangkat → disediakan **Cadangan/Pulihkan**
  (teks JSON lewat clipboard) di Profil.

Aplikasi web (Next.js + Prisma + PostgreSQL) di repo induk tetap berjalan seperti
biasa dan tidak diubah perilakunya oleh aplikasi Android ini.

## 2. Alur data

```
../content/**  (sumber konten yang sama dengan aplikasi web)
   │  npm run content  (scripts/build-content.mjs: validasi + pecah per file)
   ▼
public/data/index.json      katalog ringan (49 KB): jalur, modul, lesson, lab, tryout, tabel band
public/data/qbank.json      bank soal lesson (529 KB) — Latihan Harian & tes penempatan
public/data/lessons/*.json  satu file per lesson / listening / reading / writing / speaking
public/data/packs/*.json    30 paket tryout (grafik Writing sudah dirender ke SVG)
public/audio/**/*.mp3       audio Listening Lab dan paket (110 MB)
   │  vite build → dist/ → npx cap sync → android/app/src/main/assets/public
   ▼
APK  →  WebView memuat file lokal (https://localhost dilayani dari assets, bukan internet)
```

- Paket dibaca dari `../content/paket` memakai `lib/content/expand-pack.ts` milik web,
  jadi soal dan kuncinya selalu sama. Deskripsi band dan penilaian diri juga dipakai
  bersama; karena itu `npm install` di folder utama wajib dijalankan sekali.
- File konten dimuat **saat dibutuhkan** (`src/lib/data.ts`) dan disimpan di LRU 8 item.
- Halaman selain Beranda dipecah per halaman (code-splitting): bundle awal 31 KB gzip.

## 3. Struktur kode

```
src/
  main.tsx            titik masuk; tombol Kembali Android, lifecycle (pause → simpan), tema, pengingat
  app.tsx             router halaman, bottom navigation, toast host
  lib/
    store.ts          state progres + persistensi (debounce 300 ms, flush saat app ke latar belakang)
    grade.ts          penilai jawaban (disalin dari aplikasi web — hasil identik)
    logic.ts          SM-2, streak, XP/level, band IDP, diagnostik, set latihan adaptif
    ordering.ts       potongan soal ORDERING yang bisa diketuk
    curriculum.ts     jalur belajar, lesson berikutnya
    packs.ts          progres paket, band terbaru per skill
    modes.ts          11 mode Latihan Harian
    data.ts           pemuat konten + cache
    native.ts         haptic, toast, tema (gelap/terang/sistem + status bar), pengingat harian
    recordings.ts     rekaman Speaking (IndexedDB)
    router.ts         router hash + leave guard
  components/         design system: ui.tsx (Page, Button, Card, Sheet, Segmented, ProgressBar, Ring,
                      Skeleton, Empty, ErrorBox…), Question, QuizRunner, PassageQuestions,
                      AudioPlayer, RichText, icons (SVG inline)
  pages/              Home, Materi, PathDetail, Lesson, PracticeHub, DailyPractice, Mistakes,
                      Listening, Reading, Writing, Speaking, Tryout, Pack (paket, ujian
                      Writing/Speaking), Score (penjelasan skor), Diagnostic, Progress,
                      Profile, Onboarding
android/              proyek native Capacitor (ikon & splash vektor, izin, signing)
tests/                Vitest: logika, store, dan integritas seluruh konten nyata
```

## 4. Native Android

| Kebutuhan | Implementasi |
|---|---|
| Splash screen | Android 12+: `windowSplashScreen*` (biru Oxford + topi wisuda emas). Android 8–11: layer-list yang sama. |
| Ikon | Ikon adaptif vektor + lapisan monokrom (ikon bertema Android 13). |
| Status/navigation bar | Edge-to-edge, `SystemBars` Capacitor menyuntik `--safe-area-inset-*` ke CSS; warna ikon status bar mengikuti tema. |
| Tombol Kembali | Mundur satu halaman; di tab utama → Beranda; di Beranda → keluar. Tryout berjalan tetap tersimpan. |
| Lifecycle | `pause`/`visibilitychange`/`pagehide` → progres langsung disimpan. Timer tryout memakai tenggat absolut sehingga tetap benar setelah aplikasi diminimalkan/ditutup; bila waktu habis saat ditutup, jawaban dikirim otomatis saat dibuka. |
| Mikrofon | `RECORD_AUDIO` diminta saat pertama merekam; bila ditolak / tidak ada mikrofon, Speaking tetap bisa dilatih dengan timer. |
| Notifikasi | Pengingat belajar harian lokal (`@capacitor/local-notifications`), alarm tidak-presisi (tanpa `SCHEDULE_EXACT_ALARM`). |
| Haptic | Getar ringan saat mengetuk, sukses/gagal saat menjawab (bisa dimatikan). |
| Tema | Terang, Gelap, Ikuti sistem. Latar jendela native memakai warna malam agar tidak ada kilatan putih. |
| Offline | Seluruh aplikasi offline. Tidak ada deteksi jaringan karena tidak ada yang membutuhkan jaringan. |

## 5. Keamanan & privasi
- Tidak ada rahasia di APK; tidak ada panggilan jaringan keluar.
- `webContentsDebuggingEnabled: false`, `allowMixedContent: false`.
- Rilis: R8 minify + shrink resources. Keystore & password di luar Git (`android/keystore.properties` di-gitignore).
- Data pengguna hanya di HP; Android Auto Backup dapat mencadangkannya ke akun Google pengguna.

## 6. Performa
- Bundle awal 72 KB (31 KB gzip); halaman lain 1–14 KB masing-masing, dimuat saat dibuka.
- Font sistem (tanpa unduhan font), ikon SVG inline, foto profil 6 KB.
- Konten dipecah per file; JSON besar (qbank) hanya dimuat oleh Latihan Harian & tes penempatan.
- Penyimpanan di-debounce; riwayat jawaban dibatasi 3.000 entri; rekaman Speaking maksimal 30.
