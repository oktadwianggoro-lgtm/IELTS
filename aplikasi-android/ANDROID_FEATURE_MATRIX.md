# ANDROID_FEATURE_MATRIX

Status: **Working** = diimplementasikan dan diuji otomatis (Playwright, viewport HP 393×851,
build produksi) · **Needs Fix** · **Not Implemented** · **Blocked** = sudah diimplementasikan
tetapi belum bisa diverifikasi karena butuh HP/emulator Android (tidak tersedia di mesin build).

Pengujian: lihat ANDROID_TEST_REPORT.md. Tanggal: 21 Desember 2026.

## Menu & halaman

| # | Menu / fitur | Status | Bukti / catatan |
|---|---|---|---|
| 1 | Onboarding (nama, target band, tanggal ujian, target harian) | Working | QA: pengguna baru diarahkan ke `/mulai`, data tersimpan |
| 2 | Tes penempatan (24 soal Starter→C1, hasil level + per skill + jalur saran) | Working | QA: dikerjakan sampai hasil |
| 3 | Beranda: sapaan + foto, target harian (ring), streak, level/XP, target band, hitung mundur ujian, lanjutkan lesson, akses cepat | Working | QA + tangkapan layar |
| 4 | Belajar: 6 jalur utama (timeline CEFR/band, progres, rekomendasi) + 5 jalur pendamping | Working | QA |
| 5 | Detail jalur: modul per skill, status lesson selesai/skor | Working | QA |
| 6 | Lesson: tujuan, penjelasan, konsep inti, contoh, tabel, kesalahan umum, strategi, latihan terbimbing/mandiri (petunjuk), ringkasan, checklist, tugas | Working | QA |
| 7 | Bookmark lesson + daftar "Ditandai" di Belajar | Working | QA |
| 8 | Kuis lesson (Periksa → pembahasan → Lanjut, ringkasan, lesson berikutnya) | Working | QA |
| 9 | Latihan Harian adaptif (10 soal: skill lemah, lesson terbaru, review jatuh tempo) | Working | QA |
| 10 | Buku Kesalahan + review berjadwal SM-2 (Sulit/Bisa/Mudah) | Working | QA + unit test |
| 11 | Listening Lab (6 audio): pemutar (putar/jeda, geser, −10 dtk, 0.75/1/1.25×), soal, periksa, transkrip, ulangi | Working | QA: audio benar-benar berputar (currentTime > 2 dtk) |
| 12 | Reading Lab (8 bacaan): tab Teks/Soal, periksa, bukti di teks, ulangi | Working | QA |
| 13 | Writing Lab (17 tugas): editor, hitung kata, timer, draf tersimpan otomatis, bandingkan dengan contoh, checklist nilai diri, riwayat | Working | QA |
| 14 | Speaking Lab (14 topik): kartu soal, persiapan, rekam, putar ulang, jawaban model, checklist, riwayat rekaman | Working | QA dengan mikrofon virtual Chromium |
| 15 | Mini tryout (6 tes): timer tenggat, navigator soal, tandai soal, section, audio sekali putar, kirim, skor/band, pembahasan, riwayat | Working | QA: jawaban tetap ada setelah dibuka ulang; terkirim otomatis bila waktu habis saat aplikasi ditutup |
| 16 | Perkiraan band (tabel IDP, hanya tes 40 soal; di bawah rentang tabel → tidak ditebak) | Working | Unit test + uji tabel |
| 17 | Progres: streak, level, akurasi, grafik aktivitas 14 hari, akurasi per skill, ringkasan, tryout terakhir, 9 pencapaian | Working | QA; semua angka dari data nyata pengguna |
| 18 | Profil & Pengaturan: nama, target band/harian, tanggal ujian, tema, getar, pengingat, cadangan, pulihkan, hapus data | Working (web) | QA: tema gelap, salin cadangan, tolak teks salah, pulihkan, dialog hapus |
| 19 | Mode gelap / terang / ikuti sistem | Working | QA + tangkapan layar |
| 20 | Toast, dialog konfirmasi, skeleton, empty state, error state | Working | QA |
| 21 | Tata letak 360 px – 800 px (HP kecil s/d tablet) tanpa scroll horizontal | Working | QA |
| 21a | 30 paket tryout empat skill, mode Ujian dan Latihan | Working | `qa-paket.cjs` |
| 21b | Ujian Writing dan Speaking: timer, rekaman, contoh jawaban, penilaian diri | Working | `qa-paket.cjs`; mikrofon virtual |
| 21c | Skor IELTS: arti band, tabel, contoh Band 5–9, kalkulator | Working | `qa-paket.cjs` |
| 21d | 11 mode Latihan Harian | Working | `qa-paket.cjs` |
| 21e | Aksesibilitas otomatis (axe), terang dan gelap | Working | `qa-paket.cjs` |

## Native Android

| # | Fitur | Status | Catatan |
|---|---|---|---|
| 22 | Build APK debug / APK rilis bertanda tangan / AAB | Working | Gradle berhasil; `apksigner verify` (v2) & `jarsigner -verify` lulus |
| 23 | Ikon adaptif + ikon bertema, splash screen | Blocked | Resource vektor ter-build; tampilan perlu dicek di HP |
| 24 | Tombol Kembali Android | Blocked | Diimplementasikan di `main.tsx`; perlu HP |
| 25 | Getar (haptic) | Blocked | Hanya aktif di native |
| 26 | Pengingat harian (notifikasi lokal, izin Android 13) | Blocked | Perlu HP untuk izin & jadwal |
| 27 | Izin mikrofon native & perekaman di WebView Android | Blocked | Diuji di Chromium desktop, belum di HP |
| 28 | Safe area / status bar edge-to-edge, warna ikon status bar ikut tema | Blocked | Perlu HP |
| 29 | Simpan saat diminimalkan / ditutup (lifecycle) | Working (web) / Blocked (native) | Logika diuji di browser (reload/tutup tab); event `pause` native perlu HP |

## Tidak berlaku (keputusan offline tanpa server)

| Fitur di master prompt | Status | Alasan |
|---|---|---|
| Login / logout / akun / token / session | Not Implemented (sengaja) | Aplikasi tanpa akun — keputusan pemilik ("tanpa server") |
| Sinkronisasi progres ke server, API, database | Not Implemented (sengaja) | Tidak ada backend; pengganti: Cadangan/Pulihkan manual |
| Push notification dari server | Not Implemented (sengaja) | Diganti pengingat lokal |
| Deteksi jaringan / mode offline | Tidak diperlukan | Seluruh aplikasi offline |
| Upload / download file | Not Implemented | Tidak ada fitur yang membutuhkannya; cadangan memakai clipboard |
| Penilaian Writing/Speaking otomatis (AI) | Not Implemented | Butuh server/AI; diganti contoh jawaban + checklist nilai diri |
| Highlight teks di Reading | Not Implemented | Belum dikerjakan |
| Rotasi layar khusus landscape | Not Implemented | Tata letak responsif mengikuti lebar layar, tanpa desain landscape khusus |
