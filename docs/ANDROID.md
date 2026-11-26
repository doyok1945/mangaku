# MANGAKU Android 1.1.0

APK MANGAKU 1.1.0 adalah shell Android standalone yang menampilkan:

```text
https://mangaku-iota.vercel.app
```

Aplikasi tidak membuka Chrome atau Custom Tabs. Toolbar browser tidak ada karena WebView berada langsung di dalam Activity MANGAKU.

## Identitas aplikasi

| Item | Nilai |
| --- | --- |
| Nama | MANGAKU |
| Package | `com.mangaku.reader` |
| Versi | 1.1.0 |
| Version code | 2 |
| Minimum Android | 7.0, API 24 |
| Target SDK | 36 |
| APK | `public/downloads/MANGAKU-v1.1.0.apk` |
| SHA-256 APK | `18F7165E3CD7C88961DD26E35D48FAA1A29A59EAE7210A07A3FB27D672D27C78` |
| Ukuran | 40220 byte, sekitar 40 KB |

APK ditandatangani dengan kunci yang sama seperti versi 1.0.0, sehingga dapat dipasang sebagai pembaruan tanpa uninstall.

Sertifikat SHA-256:

```text
C3:EF:F2:0E:78:3D:82:AB:F2:A8:D3:C7:35:A9:72:26:28:57:94:16:B0:DA:A1:AA:70:29:A6:0E:0F:C2:81:44
```

## Penyebab masalah versi 1.0.0

Versi 1.0.0 dibangun sebagai Trusted Web Activity dengan:

```text
fallbackType: customtabs
```

TWA membutuhkan Chrome dan verifikasi Digital Asset Links di perangkat. Ketika TWA tidak tersedia atau verifikasi gagal, Android Browser Helper membuka Chrome Custom Tab. Custom Tab menampilkan alamat, tombol Close, Share, dan menu browser.

Asset links domain sudah valid, tetapi ketergantungan pada Chrome dan verifikasi perangkat tetap membuat fallback Custom Tab mungkin terjadi. Solusi 1.1.0 adalah WebView native, bukan overlay untuk menutupi toolbar.

## Arsitektur 1.1.0

- `MainActivity` membuat WebView penuh tanpa address bar.
- Loading screen adalah layout Android native, bukan halaman web.
- Error screen dan tombol Coba lagi juga native.
- Website, Supabase, autentikasi web, katalog MangaDex, dan reader tidak berubah.
- Cookie, DOM storage, dan session Supabase tersimpan di WebView.
- File upload admin dan avatar memakai file chooser Android.
- Tombol Back kembali ke halaman web sebelumnya.
- Tautan di luar domain MANGAKU dibuka di browser eksternal.
- Download link membuka browser eksternal.
- Tidak ada JavaScript bridge yang mengekspos API Android ke halaman web.

## Urutan pembukaan

1. Ikon launcher membuka `MainActivity`.
2. Layout native langsung menampilkan logo, partikel, judul MANGAKU, tagline, dan progress indicator.
3. WebView dibuat dan memuat halaman produksi.
4. Android memeriksa `document.readyState`, elemen `main`, isi halaman, dan penanda `data-mangaku-ready`.
5. Penanda dibuat oleh komponen web `AppReadyMarker` setelah React selesai hidrasi.
6. Setelah semua kondisi benar, loading screen memudar dan WebView muncul dengan fade.
7. Jika gagal, error screen native muncul dengan tombol Coba lagi.

Timeout 30 detik hanya dipakai untuk menampilkan error. Loading tidak ditutup berdasarkan waktu.

## Lokasi signing key

```text
android-app/mangaku.keystore
```

Alias:

```text
mangaku
```

Password keystore:

```text
.android-twa-private/keystore-password.txt
```

Kedua lokasi diabaikan oleh Git dan Vercel. Cadangkan keduanya. Kunci yang sama diperlukan untuk memperbarui aplikasi tanpa uninstall.

## Build ulang

Toolchain:

```text
.android-toolchain/jdk
.android-toolchain/sdk
.android-toolchain/gradle-home
```

Buka PowerShell di `D:\PROJEKAPK`:

```powershell
$root = "D:\PROJEKAPK\.android-toolchain"
$jdk = Get-ChildItem "$root\jdk" -Directory | Select-Object -First 1
$env:JAVA_HOME = $jdk.FullName
$env:Path = "$($jdk.FullName)\bin;$root\sdk\platform-tools;$root\sdk\build-tools\36.1.0;$env:Path"
$env:USERPROFILE = "$root\home"
$env:HOME = "$root\home"
$env:LOCALAPPDATA = "$root\home\AppData\Local"
$env:APPDATA = "$root\home\AppData\Roaming"
$env:TEMP = "$root\tmp"
$env:TMP = "$root\tmp"
$env:ANDROID_HOME = "$root\sdk"
$env:ANDROID_SDK_ROOT = "$root\sdk"
$env:ANDROID_USER_HOME = "$root\android-home"
$env:GRADLE_USER_HOME = "$root\gradle-home"
$env:GRADLE_OPTS = "-Duser.home=$root\home -Djava.io.tmpdir=$root\tmp"
$env:JAVA_TOOL_OPTIONS = "-Djava.io.tmpdir=$root\tmp"
$env:MANGAKU_KEYSTORE_PASSWORD = (Get-Content "D:\PROJEKAPK\.android-twa-private\keystore-password.txt" -Raw).Trim()
$env:MANGAKU_KEY_PASSWORD = $env:MANGAKU_KEYSTORE_PASSWORD
```

Build:

```powershell
cd D:\PROJEKAPK\android-app
.\gradlew.bat assembleRelease
```

Hasil:

```text
android-app/app/build/outputs/apk/release/app-release.apk
```

Salin ke folder unduhan dan ganti nama:

```powershell
Copy-Item .\app\build\outputs\apk\release\app-release.apk `
  ..\public\downloads\MANGAKU-v1.1.0.apk -Force
```

Perbarui checksum di halaman `/download` setelah APK berubah.

## Komponen native

```text
android-app/app/src/main/java/com/mangaku/reader/MainActivity.java
android-app/app/src/main/java/com/mangaku/reader/ParticleView.java
android-app/app/src/main/res/layout/activity_main.xml
android-app/app/src/main/res/values/colors.xml
android-app/app/src/main/res/values/strings.xml
android-app/app/src/main/res/values/themes.xml
android-app/app/src/main/res/values-v31/themes.xml
```

Loading screen memakai:

- logo MANGAKU;
- judul serif dengan aksen emas pada "KU";
- tagline "Menyiapkan dunia manga untukmu...";
- partikel ringan berbasis Canvas;
- progress bar indeterminate;
- fade dan zoom logo, fade tagline, serta fade transition ke WebView.

Partikel dibatasi 26 objek, memakai satu Paint, berhenti saat loading selesai, dan tidak memakai alokasi per frame.

## Penanda kesiapan web

Komponen:

```text
components/app-ready-marker.tsx
```

Komponen ini tidak terlihat dan tidak mengubah layout. Setelah hidrasi React, komponen menulis:

```text
document.documentElement.dataset.mangakuReady = "true"
```

APK menunggu penanda ini sebelum menghilangkan loading screen.

## Catatan

- Tidak perlu Chrome atau Custom Tabs.
- Tidak perlu Digital Asset Links untuk shell WebView. File asset links lama tetap tersedia untuk kompatibilitas domain.
- APK 1.1.0 menggunakan package dan signing key yang sama dengan 1.0.0.
- Login lama di Chrome TWA tidak otomatis pindah ke WebView karena storage Chrome dan WebView berbeda. Pengguna cukup masuk sekali di APK baru. Data akun, bookmark, dan progres tetap ada di Supabase.
- APK tetap membutuhkan internet.
- APK bukan aplikasi native penuh. Konten dan fitur berasal dari aplikasi web, tetapi pembukaan, loading, dan error dikendalikan native.

