# Okta Goes to Oxford — aplikasi Android

Aplikasi belajar IELTS untuk HP Android yang **berjalan tanpa internet dan tanpa server**.
Semua materi (106 lesson, 750+ soal), audio Listening, Reading, Writing, Speaking, dan
tryout ada di dalam APK; progres tersimpan di HP.

**Pasang di HP:** salin `hasil-apk/OktaGoesToOxford-1.0.0.apk` ke HP lalu buka → Instal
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
npm install && npm test     # pasang dependensi & uji
npm run dev                 # pratinjau di browser (http://localhost:5300)
npm run android             # APK debug + APK rilis + AAB → hasil-apk/
```
