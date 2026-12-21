# ANDROID_TEST_REPORT

Tanggal: 21 Desember 2026 · Versi: 1.1.0 (versionCode 2) · Mesin: Windows 11, tanpa HP/emulator Android.

Laporan ini hanya mencantumkan yang **benar-benar dijalankan**. Yang belum bisa diuji ditulis
terang-terangan di bagian 5.

## 1. Ringkasan

| Pengujian | Hasil |
|---|---|
| Typecheck (`tsc --noEmit`, strict) | Lulus, 0 error |
| Unit + integritas konten (`npm test`, Vitest) | **26/26 lulus** |
| QA end-to-end semua menu (`tests-e2e/qa-menu.cjs`, Playwright Chromium, viewport HP 393×851, build produksi) | **27/27 lulus**, 0 error JavaScript, 0 request gagal |
| QA paket tryout, skor, dan mode latihan (`tests-e2e/qa-paket.cjs`, dengan axe) | **36/36 lulus** |
| Tata letak 360×640 dan 800×1280 | Tanpa scroll horizontal di 6 halaman utama |
| Build Gradle: APK debug, APK rilis, AAB | **Berhasil** |
| Tanda tangan APK rilis (`apksigner verify`) | Lulus (APK Signature Scheme v2) |
| Tanda tangan AAB (`jarsigner -verify`) | Lulus |
| Uji di HP/emulator Android | **Belum dilakukan** — tidak ada perangkat (lihat bagian 5) |

## 2. Unit test & integritas konten (Vitest)

`tests/content.test.ts` membaca **seluruh konten nyata** yang dikemas ke APK:
- 900+ soal (lesson, listening, reading): setiap soal **bisa dijawab benar lewat input
  yang disediakan UI** (pilihan, tombol TRUE/FALSE/NOT GIVEN, chip urutan yang diketuk, isian).
- Soal pilihan ganda/matching punya opsi & kunci tunggal; kunci TFNG/YNNG valid.
- Jawaban kosong selalu dinilai salah.
- Jumlah soal tiap tryout sesuai katalog; semua file audio tryout ada.
- Tabel band IDP: tanpa celah/tumpang tindih dari skor terendah tabel sampai 40.

`tests/logic.test.ts`: penilai jawaban (huruf besar/kecil, kutip miring, tanda baca, urutan),
streak lintas bulan/tahun, band & overall band (pembulatan 0,5), XP/level, SM-2, diagnostik, util.

`tests/store.test.ts`: Buku Kesalahan masuk/keluar (SM-2), bookmark, cadangan→pulihkan identik,
pulihkan menolak teks rusak **tanpa mengubah data**, data lama tetap terbaca dengan default baru.

## 3. QA end-to-end (27 skenario, semuanya lulus)

Pengguna baru → onboarding → tes penempatan (24 soal) → hasil → Beranda → Belajar → jalur →
lesson → bookmark (toast) → kuis lesson → daftar "Ditandai" → Latihan Harian → Buku Kesalahan +
review → **Listening: audio benar-benar diputar** (posisi > 2 detik), jawab, periksa, transkrip →
Reading: teks/soal, periksa → Writing: tulis, bandingkan, simpan, riwayat → **Speaking: rekam
dengan mikrofon** (perangkat virtual Chromium), simpan → Tryout: mulai, jawab, tandai soal,
**muat ulang → jawaban & timer tetap**, navigator menandai soal bertanda, **tutup aplikasi,
buka lagi setelah waktu habis → terkirim otomatis** + hasil + pembahasan → Progres (grafik) →
Profil: tema gelap, salin cadangan ke clipboard, tolak teks cadangan salah, pulihkan berhasil,
dialog hapus terkunci sampai mengetik HAPUS → data tetap ada setelah muat ulang.

Tangkapan layar terang & gelap diperiksa manual (Beranda, Belajar, Latihan, Progres, Profil, Tryout).

## 4. Bug yang ditemukan & diperbaiki selama QA
| Bug | Perbaikan |
|---|---|
| Dialog (Sheet) di halaman Profil tertutup bottom navigation (stacking context animasi halaman) | Sheet dirender lewat portal ke `<body>`; bottom nav disembunyikan di Profil |
| Kelas `.card` menimpa warna/gradien utilitas (kartu Latihan Harian kehilangan warna emas; teks tak terbaca di mode gelap) | `.card` dipindah ke `@layer components` |
| Mode gelap: teks biru Oxford di atas emas, progress bar & ring gelap di atas gelap, chip terpilih | Token `--color-bar`, aturan khusus `.dark` |
| Tryout: memutar audio sekali langsung menyembunyikan pemutar | Pemutar tetap tampil selama diputar di sesi itu |
| Tryout 40 soal dengan skor di bawah tabel konversi menampilkan alasan yang salah | Pesan khusus "di bawah rentang tabel"; band tidak ditebak (sama seperti aplikasi web) |
| Tryout kedaluwarsa di daftar menampilkan sisa waktu negatif | "Waktu habis · ketuk untuk melihat hasil" |
| Label "target" di grafik bertabrakan dengan batang hari ini | Label dipindah ke kiri |
| Signing rilis tidak diterapkan (DSL AGP 9) | `signingConfigs.create(...)` + assignment; diverifikasi `signingReport` & `apksigner` |

## 5. Belum diuji (butuh HP Android)
Tidak ada emulator/HP di mesin build, jadi hal berikut **belum diverifikasi** walau sudah
diimplementasikan dan ter-build:
- Instalasi APK, ikon adaptif/bertema, splash screen.
- Tombol Kembali Android, edge-to-edge/safe area, warna ikon status bar.
- Izin mikrofon dan perekaman di WebView Android.
- Izin notifikasi Android 13+ dan pengingat harian.
- Getar (haptic).
- Lifecycle native (aplikasi diminimalkan, layar terkunci, aplikasi dihentikan sistem).
- Performa nyata (waktu buka, RAM) di HP kelas menengah.

### Daftar uji manual di HP (±10 menit)
1. Pasang `hasil-apk/OktaGoesToOxford-1.1.0.apk` → ikon topi wisuda emas muncul, buka → splash biru.
2. Onboarding → tes penempatan → Beranda (foto, nama).
3. Listening: putar audio, geser, ubah kecepatan; tekan Home lalu kembali → audio berhenti, posisi tetap.
4. Speaking: tekan Mulai → izinkan mikrofon → rekam → putar ulang terdengar.
5. Tryout: mulai, jawab 2 soal, tekan Home, buka aplikasi lain, kembali → timer tetap berjalan, jawaban ada.
6. Profil: tema Gelap → status bar ikut gelap; aktifkan pengingat → izinkan notifikasi → notifikasi muncul di jam yang dipilih.
7. Tombol Kembali: dari lesson → kembali ke jalur; di Beranda → keluar aplikasi.
8. Tutup paksa aplikasi lalu buka → progres tetap ada.
