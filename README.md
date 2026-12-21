# Success IELTS

Aplikasi belajar IELTS dari nol sampai mahir, untuk penutur bahasa Indonesia.
Penjelasan berbahasa Indonesia, materi ujian berbahasa Inggris.

Repositori ini berisi dua aplikasi yang memakai konten yang sama:

| Aplikasi | Untuk | Letak |
| --- | --- | --- |
| **Success IELTS** | Web, di laptop atau HP lewat browser | folder ini |
| **Okta Goes to Oxford** | Android, tanpa internet | `aplikasi-android/` |

Aplikasi ini bukan produk resmi IELTS. Semua soal ditulis untuk aplikasi ini, dan
semua skor di dalamnya adalah perkiraan untuk latihan.

## 1. Success IELTS (web)

Siswa langsung memakai aplikasi tanpa mendaftar. Setiap browser mendapat akun
tamu otomatis, jadi progres hilang bila cookie dihapus. Login hanya untuk admin
dan guru di `/login`.

## 2. Okta Goes to Oxford (Android)

Seluruh materi, audio, dan paket tryout dikemas di dalam APK. Tidak ada server,
akun, atau koneksi internet. Progres tersimpan di HP dan bisa dicadangkan dari
menu Profil. Progres Android dan web tidak tersinkron; rancangannya bila suatu
saat dibutuhkan ada di [docs/SINKRONISASI-OPSIONAL.md](docs/SINKRONISASI-OPSIONAL.md).

## 3. Fitur utama

- **Materi**: 106 pelajaran dengan 1.069 soal, dari Starter sampai C1.
- **30 paket tryout Academic**: tiap paket berisi Listening (40 soal, 4 audio),
  Reading (40 soal, 3 bacaan), Writing (2 tugas), dan Speaking (3 bagian).
  Urutannya dari Foundation sampai Expert.
- **Dua mode tryout**: Ujian (berwaktu, kunci dibuka setelah selesai) dan Latihan
  (tanpa waktu, jawaban bisa diperiksa per soal).
- **Lab** Listening, Reading, Writing, dan Speaking untuk latihan per skill.
- **Latihan Harian** adaptif dengan 11 pilihan mode, serta **Buku Kesalahan** yang
  menjadwalkan ulang soal yang salah (SM-2).
- **Skor IELTS dijelaskan** (`/skor-ielts`): arti band 0–9, asal angkanya, contoh
  jawaban Band 5–9, dan kalkulator.
- **Beranda dan Progres** dari data latihan yang sebenarnya; XP, streak, pencapaian.
- **Panel admin** (`/admin`) untuk konten, laporan soal, dan pengguna.

Yang belum ada: penilaian Writing dan Speaking otomatis, tryout General Training
empat skill, pembayaran, dan aksen Inggris selain Amerika di audio.

## 4. Teknologi

- Web: Next.js 16, React 19, TypeScript, Tailwind CSS 4, Prisma 7, PostgreSQL, NextAuth.
- Android: Capacitor 9, Preact, Vite 8, Tailwind CSS 4.
- Pengujian: Vitest, Playwright, axe.

## 5. Struktur project

```
app/                 halaman web (Next.js App Router)
components/          komponen antarmuka
lib/                 logika: penilaian, skor, latihan, konten, auth
content/             sumber semua materi (JSON), termasuk content/paket/
prisma/              skema, migrasi, seed
public/audio/        audio Listening
scripts/             launcher dan alat konten
tests/  e2e/         unit test dan tes browser
aplikasi-android/    aplikasi Android
deploy/              contoh konfigurasi server
docs/                dokumentasi
```

## 6. Instalasi

Prasyarat: Node.js 24+, npm 11+, dan PostgreSQL atau Docker.

```bash
npm install
```

Bila npm gagal dengan `UNABLE_TO_GET_ISSUER_CERT_LOCALLY` (jaringan kantor), set
dulu `NODE_OPTIONS=--use-system-ca`:

```bash
$env:NODE_OPTIONS = "--use-system-ca"      # PowerShell
export NODE_OPTIONS="--use-system-ca"      # bash
```

Repositori berukuran besar karena memuat sekitar 110 MB audio.

## 7. Menjalankan web

### Windows, satu klik

Klik dua kali **`Jalankan-Aplikasi.bat`**. Skrip ini memasang dependensi,
menyalakan PostgreSQL proyek di port 5434 (data di `.local\pgdata`, atau lewat
Docker bila PostgreSQL tidak terpasang), menjalankan migrasi dan seed, memuat
materi, membangun versi produksi, lalu membuka http://localhost:3200.

Pembukaan pertama atau setelah kode berubah butuh beberapa menit; berikutnya
hanya beberapa detik. Tutup jendela hitamnya untuk menghentikan aplikasi.

| Opsi | Fungsi |
| --- | --- |
| `-Dev` | Mode pengembangan dengan hot reload |
| `-BuildUlang` | Paksa build produksi ulang |
| `-TanpaServer` | Siapkan semuanya tanpa menjalankan server |

### Manual

Siapkan database dulu (bagian 10), lalu:

```bash
npm run dev                      # pengembangan, http://localhost:3200
npm run build && npm run start   # produksi
```

## 8. Menjalankan Android

Untuk memakai: salin `aplikasi-android/hasil-apk/OktaGoesToOxford-1.1.0.apk` ke HP
dan buka. File APK tidak disimpan di Git, jadi harus dibangun dulu di komputer.

```bash
npm install                      # di folder utama; tipe dan pembaca paket dipakai bersama
cd aplikasi-android
npm install
npm run dev                      # pratinjau di browser, http://localhost:5300
npm run android                  # APK dan AAB ke hasil-apk/
```

Syarat Android SDK dan penandatanganan: [ANDROID_SETUP.md](aplikasi-android/ANDROID_SETUP.md)
dan [ANDROID_RELEASE_GUIDE.md](aplikasi-android/ANDROID_RELEASE_GUIDE.md).

## 9. Menjalankan test

```bash
npm run typecheck
npm run lint
npm run test                     # unit test
npm run test:e2e                 # tes browser, memakai database lokal
npm run content:validate         # memeriksa semua materi

cd aplikasi-android
npm test
npm run build && npx vite preview --port 5310    # biarkan berjalan
npm run qa                                       # di terminal lain
```

## 10. Database

Salin `.env.example` ke `.env.local`, isi `DATABASE_URL`, `AUTH_SECRET`, dan akun
admin awal, lalu:

```bash
npx prisma migrate deploy
npx prisma db seed
npm run content:import:publish
```

File `.env*` berisi rahasia dan tidak boleh masuk Git.

## 11. Mengelola konten

Semua materi berupa JSON di `content/`. Setelah mengubahnya:

```bash
npm run content:validate         # periksa format dan kunci
npm run content:import           # masuk database sebagai DRAFT
npm run content:import:publish   # masuk dan terbitkan yang masih DRAFT
```

Paket tryout ada di `content/paket/paket-NN.json`. Cara menulisnya, memeriksanya,
dan membuat audionya: [docs/PANDUAN-PAKET-TRYOUT.md](docs/PANDUAN-PAKET-TRYOUT.md).
Aplikasi Android mengambil konten yang sama lewat `npm run content` di foldernya.

## 12. Sistem skor

- **Listening dan Reading**: jumlah benar dari 40 dikonversi ke band dengan tabel.
- **Writing dan Speaking**: siswa menilai diri per kriteria. Aplikasi tidak pernah
  menampilkannya sebagai skor otomatis atau resmi.
- **Overall**: rata-rata empat skill, dibulatkan ke 0,5 terdekat.

Sumber tabel dan batasannya: [docs/SCORING.md](docs/SCORING.md).

## 13. Deployment

Aplikasi web dirancang untuk satu VPS dengan Docker Compose dan Nginx. Langkahnya
di [docs/DEPLOY.md](docs/DEPLOY.md).

## Dokumen lain

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): susunan teknis tiap fitur.
- [docs/DECISIONS.md](docs/DECISIONS.md): keputusan teknis dan alasannya.
- [docs/AUDIT-MATERI.md](docs/AUDIT-MATERI.md): hasil pemeriksaan semua soal.
- [CHANGELOG.md](CHANGELOG.md): riwayat perubahan.
