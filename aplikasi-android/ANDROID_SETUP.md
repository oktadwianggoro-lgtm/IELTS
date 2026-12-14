# ANDROID_SETUP — menjalankan & mengembangkan

## Prasyarat
| Alat | Versi | Catatan |
|---|---|---|
| Node.js | 22+ | `npm` |
| JDK | 21 | mis. Temurin 21. Di mesin pengembang: `D:/AndroidTools/jdk/jdk-21.0.13.1+2` |
| Android SDK | platform `android-37.0`, build-tools `37.0.0`, platform-tools | Di mesin pengembang: `D:/AndroidTools/sdk` |

Set `JAVA_HOME` dan `ANDROID_HOME` (skrip build juga mencoba `D:/AndroidTools` otomatis).
Buat `android/local.properties` berisi `sdk.dir=<path SDK>` bila membuka di Android Studio.

> **Jaringan kantor dengan proxy SSL**: npm → `set NODE_OPTIONS=--use-system-ca`;
> Gradle/Java memakai penyimpanan sertifikat Windows (`-Djavax.net.ssl.trustStoreType=Windows-ROOT`,
> sudah diatur otomatis oleh `scripts/build-android.mjs`). Validasi SSL **tidak** dimatikan.

## Perintah
Jalankan dari folder `aplikasi-android/`:

```bash
npm install              # sekali
npm run content          # salin & validasi konten dari ../content dan audio dari ../public/audio
npm run dev              # pratinjau di browser: http://localhost:5300 (pakai mode HP di DevTools)
npm test                 # unit test + uji integritas konten
npm run build            # content + typecheck + build web ke dist/
npm run android:debug    # APK debug → hasil-apk/
npm run android          # APK debug + APK rilis + AAB → hasil-apk/
npx cap open android     # buka di Android Studio (opsional)
```

## Konfigurasi lingkungan
Aplikasi tidak punya backend, jadi **tidak ada** URL server / environment dev-staging-prod
untuk API. Yang dapat dikonfigurasi:
- `package.json` → `version` (ditampilkan di Profil).
- `android/app/build.gradle` → `versionCode` / `versionName` (naikkan setiap rilis).
- `capacitor.config.ts` → `appId` (`id.okta.goestooxford`), nama aplikasi.

## Memperbarui konten
Konten diambil dari `../content` (sumber yang sama dengan aplikasi web). Setelah konten
berubah: `npm run content && npm test` — tes akan gagal bila ada soal yang tidak bisa
dijawab benar, referensi rusak, atau audio hilang.
