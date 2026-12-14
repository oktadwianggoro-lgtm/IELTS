# ANDROID_RELEASE_GUIDE — build APK & AAB

## Identitas aplikasi
| | |
|---|---|
| Nama | Okta Goes to Oxford |
| Application ID | `id.okta.goestooxford` (debug: `id.okta.goestooxford.debug`, label "Oxford (Debug)") |
| Versi | `versionName 1.0.0`, `versionCode 1` (`android/app/build.gradle`) |
| minSdk / targetSdk / compileSdk | 26 (Android 8.0) / 37 / 37 |
| Izin | INTERNET (WebView), RECORD_AUDIO, MODIFY_AUDIO_SETTINGS (Speaking), POST_NOTIFICATIONS, RECEIVE_BOOT_COMPLETED, WAKE_LOCK (pengingat), VIBRATE (haptic). `SCHEDULE_EXACT_ALARM` dihapus. |

## 1. Signing (sekali saja)
Keystore **tidak boleh** masuk Git. Buat di luar repo:

```bash
keytool -genkeypair -v -keystore D:/AndroidTools/keystore/okta-goes-to-oxford.jks \
  -alias okta-goes-to-oxford -keyalg RSA -keysize 4096 -validity 10000
```

Lalu buat `android/keystore.properties` (sudah di `.gitignore`):

```properties
storeFile=D:/AndroidTools/keystore/okta-goes-to-oxford.jks
storePassword=<password>
keyAlias=okta-goes-to-oxford
keyPassword=<password>
```

> Di mesin pengembang keystore sudah dibuat; salinan properti ada di
> `D:/AndroidTools/keystore/okta-goes-to-oxford.properties`. **Cadangkan keduanya**
> (mis. ke penyimpanan pribadi terenkripsi). Kehilangan keystore = tidak bisa
> memperbarui aplikasi yang sudah terpasang / di Play Store.

Tanpa `keystore.properties`, build rilis tetap jalan tetapi menghasilkan APK *unsigned*.

## 2. Build
```bash
cd aplikasi-android
npm run android
```
Hasil di `hasil-apk/`:
- `OktaGoesToOxford-<versi>-debug.apk` — untuk pengujian
- `OktaGoesToOxford-<versi>.apk` — **APK rilis bertanda tangan, untuk dipasang di HP**
- `OktaGoesToOxford-<versi>.aab` — untuk Google Play Console

## 3. Memasang di HP
1. Kirim `OktaGoesToOxford-<versi>.apk` ke HP (kabel USB, Google Drive, WhatsApp ke diri sendiri, dll.).
2. Buka file → izinkan "Instal aplikasi tidak dikenal" untuk aplikasi pembuka file → Instal.
3. Atau via USB debugging: `adb install -r hasil-apk/OktaGoesToOxford-<versi>.apk`.

Memperbarui: pasang APK baru dengan keystore yang sama — progres tetap utuh.

## 4. Rilis versi baru
1. Naikkan `version` di `package.json`, `versionCode` (+1) dan `versionName` di `android/app/build.gradle`.
2. `npm test` → `npm run android`.
3. Uji APK di HP (lihat daftar di ANDROID_TEST_REPORT.md bagian "Pengujian di perangkat").

## 5. Google Play (opsional)
Unggah `.aab`. Diperlukan juga: ikon 512×512 (`store/icon-512.png`), grafik fitur, kebijakan
privasi (aplikasi tidak mengumpulkan data; rekaman suara tetap di perangkat), dan formulir
Data Safety ("tidak ada data yang dikumpulkan/dibagikan").
