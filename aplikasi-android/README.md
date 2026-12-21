# Okta Goes to Oxford — aplikasi Android

Aplikasi belajar IELTS untuk HP Android yang **berjalan tanpa internet dan tanpa server**.
Semua materi (106 lesson, 1.069 soal), Lab, dan 30 paket tryout empat skill beserta
audionya ada di dalam APK; progres tersimpan di HP.

**Pasang di HP:** salin `hasil-apk/OktaGoesToOxford-1.1.0.apk` (112 MB) ke HP lalu buka → Instal
(izinkan "instal aplikasi tidak dikenal" bila diminta).

| Dokumen | Isi |
|---|---|
| [ANDROID_ARCHITECTURE.md](ANDROID_ARCHITECTURE.md) | Keputusan teknis, alur data, struktur kode, native |
| [ANDROID_SETUP.md](ANDROID_SETUP.md) | Prasyarat, perintah dev/test/build |
| [ANDROID_FEATURE_MATRIX.md](ANDROID_FEATURE_MATRIX.md) | Status setiap menu & fitur |
| [ANDROID_TEST_REPORT.md](ANDROID_TEST_REPORT.md) | Hasil pengujian (apa yang sudah & belum diuji) |
| [ANDROID_RELEASE_GUIDE.md](ANDROID_RELEASE_GUIDE.md) | Signing, build APK/AAB, memasang, rilis versi baru |

Perintah cepat (dari folder ini):

```bash
(cd .. && npm install)      # sekali: pembaca paket & tipe dipakai bersama aplikasi web
npm install && npm test     # pasang dependensi & uji
npm run dev                 # pratinjau di browser (http://localhost:5300)
npm run android             # APK debug + APK rilis + AAB → hasil-apk/
```
