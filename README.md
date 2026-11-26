# MANGAKU

Aplikasi baca manga, manhwa, manhua, dan komik digital dengan Next.js App Router, TypeScript, Tailwind CSS, shadcn/ui, dan Supabase. Aplikasi mencakup katalog publik, reader, akun, perpustakaan pribadi, riwayat, notifikasi chapter, PWA, serta dashboard admin.

Tidak ada data manga fiktif di dalam repository. Katalog, chapter, dan gambar diisi oleh admin ke project Supabase yang sebenarnya.

## Status implementasi

- Frontend publik: beranda, jelajah, detail manga, reader, halaman legal.
- Akun: register, login, logout, verifikasi email, lupa kata sandi, reset kata sandi, profil, avatar.
- Pembaca: bookmark, status rak, progres otomatis, riwayat, notifikasi chapter, rating, komentar, laporan.
- Admin: statistik, CRUD manga, upload cover, CRUD genre, upload chapter multi-halaman, urutan halaman, hapus halaman, moderasi komentar, role pengguna, laporan, rating.
- Database: migration SQL, RLS, trigger, function, index, storage bucket, dan policy.
- PWA: manifest, ikon, service worker, halaman offline.
- Keamanan: session Supabase, RLS, validasi Zod, rate limit, CSP nonce, secure headers, validasi upload.
- Pengujian: unit test, type check, lint, production build, Playwright smoke test.

Project Supabase sudah diverifikasi live: 23/23 pemeriksaan schema, RLS, function, bucket, Auth, dan secret key lulus. Alur admin, upload, reader, progres, bookmark, rating, komentar, notifikasi, dan isolasi dua akun juga diuji dengan data QA yang kemudian dihapus. Lihat [Verifikasi](#verifikasi).

## Teknologi

| Lapisan | Teknologi |
| --- | --- |
| Framework | Next.js 16.4 App Router |
| Bahasa | TypeScript 5.9 |
| UI | Tailwind CSS 4, komponen shadcn/ui, Radix UI, Phosphor Icons |
| Database | Supabase PostgreSQL |
| Auth | Supabase Auth |
| Storage | Supabase Storage |
| Validasi | Zod |
| Notifikasi UI | Sonner |
| Test | Vitest, Playwright |
| PWA | Manifest dan service worker manual |

## Menjalankan lokal

Prasyarat: Node.js 20.9 atau lebih baru, npm, dan project Supabase.

```bash
npm install
cp .env.example .env.local
```

Isi `.env.local`:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://kxwjxzgmkajpduktnyuk.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=...
SUPABASE_SECRET_KEY=...
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

Aturan kunci:

- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` boleh tersedia di browser.
- `SUPABASE_SECRET_KEY` hanya untuk server. Jangan pernah memakai prefiks `NEXT_PUBLIC_`.
- Jangan commit `.env.local`.
- Jangan menempelkan secret key ke client component, issue, screenshot, atau pesan publik.

Jalankan:

```bash
npm run dev
```

Buka `http://localhost:3000`.

Build produksi lokal:

```bash
npm run build
npm start
```

Build memakai webpack karena konfigurasi Turbopack di Windows dapat gagal saat membersihkan junction `sharp` di folder build.

## Konfigurasi Supabase

### 1. Periksa database yang sudah ada

Jika project pernah dipakai, buka Supabase Dashboard, masuk ke SQL Editor, dan jalankan isi `supabase/preflight.sql`. File ini hanya membaca metadata. Bandingkan tabel dan kolom yang sudah ada sebelum menjalankan migration.

### 2. Jalankan migration

Buka `supabase/apply-all.sql`, salin seluruh isinya ke SQL Editor, lalu jalankan. File ini berisi:

- pembuatan tabel, enum, index, dan constraint;
- function dan trigger;
- RLS dan column privilege;
- bucket Storage dan policy;
- seed genre;
- function workflow admin dan reader.

Semua dijalankan dalam satu transaksi. Script tidak menghapus data lama. Jika project sudah memiliki tabel lama dengan struktur berbeda, `archive-legacy.sql` memindahkannya ke schema privat `legacy` terlebih dahulu. Data lama tetap dapat diperiksa di SQL Editor, tetapi tidak diekspos ke API aplikasi.

Pada project ini, 30 baris dummy lama dari tabel `mangas` lama tersimpan di `legacy.mangas`. Schema public bersih dan tidak menampilkan data tersebut.

Verifikasi hasilnya:

```bash
# Setelah kunci tersedia
npm run db:verify
```

Atau jalankan `supabase/verify-schema.sql` di SQL Editor.

### 3. Atur URL autentikasi

Di Supabase Dashboard > Authentication > URL Configuration:

- Site URL lokal: `http://localhost:3000`
- Site URL produksi: `https://domain-anda.com`
- Redirect URLs:
  - `http://localhost:3000/auth/callback`
  - `https://domain-anda.com/auth/callback`

Di Authentication > Email Templates, gunakan tautan yang mempertahankan token hash agar callback server dapat membuat session:

Konfirmasi pendaftaran:

```text
{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=email&next=%2Fverify-email%3Fverified%3D1
```

Reset kata sandi:

```text
{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=recovery&next=%2Freset-password
```

Aplikasi juga mendukung alur `code` dari Supabase bila template memakai redirect ke `/auth/callback`.

Aktifkan konfirmasi email. Setelah email diverifikasi, pengguna dapat masuk. Jika konfirmasi email dimatikan, registrasi akan langsung membuat session dan diarahkan ke beranda.

Supabase membatasi pengiriman email pada layanan bawaan. Untuk produksi, atur SMTP kustom di Authentication > SMTP Settings. Saat pengujian, pengiriman email sempat mencapai `over_email_send_rate_limit`; UI validasi dan halaman verifikasi tetap berfungsi, tetapi pengiriman email nyata memerlukan SMTP yang layak.

### 4. Storage

Bucket berikut dibuat otomatis oleh migration:

| Bucket | Akses | Batas | MIME |
| --- | --- | --- | --- |
| `manga-covers` | publik baca, admin tulis | 5 MB | WebP, JPEG, PNG |
| `manga-pages` | publik baca, admin tulis | 15 MB | WebP, JPEG, PNG |
| `user-avatars` | privat, pemilik folder | 3 MB | WebP, JPEG, PNG |

Struktur folder:

```text
manga-covers/<manga-slug>/cover.webp
manga-pages/<manga-slug>/chapter-001/001.webp
manga-pages/<manga-slug>/chapter-001/002.webp
user-avatars/<user-id>/avatar.webp
```

Gambar chapter dan cover diunggah ke Supabase Storage, bukan Base64 di database. Avatar disajikan memakai signed URL jangka pendek.

### 5. Membuat admin pertama

1. Daftar akun melalui `/register`.
2. Verifikasi email.
3. Buka `supabase/seed-admin.sql`.
4. Ganti `admin@example.com` dengan email akun tersebut.
5. Jalankan seluruh isi file di SQL Editor.

Role tidak dapat diubah sendiri dari frontend. Perubahan role berikutnya dilakukan dari `/admin/users` dan divalidasi ulang di backend serta function database.

## Akun demo dan data

Tidak ada akun demo, manga contoh, atau chapter contoh yang ditanam. Ini mencegah klaim palsu dan menjaga agar katalog hanya berisi karya yang memang memiliki hak untuk diterbitkan.

Setelah admin pertama dibuat:

1. Buka `/admin/genres` dan pastikan genre tersedia. Migration sudah mengisi genre umum.
2. Buka `/admin/manga/new`, unggah cover, isi metadata, dan pilih genre.
3. Buka `/admin/chapters/new`, pilih manga, unggah halaman, atur urutan, lalu terbitkan.
4. Periksa halaman publik dan reader.

## Struktur proyek

```text
app/
  (auth)/              halaman login dan pemulihan akun
  (site)/              halaman publik dan akun pembaca
  admin/               dashboard admin
  api/                 endpoint progres, pencarian, kunjungan
  auth/                callback autentikasi
  read/                reader chapter
actions/                server actions untuk mutasi
components/
  admin/               formulir dan tabel admin
  auth/                form autentikasi
  comments/            diskusi dan laporan
  library/             rak dan riwayat
  profile/             profil dan keamanan
  reader/              reader, pengaturan, daftar halaman
  ui/                  komponen shadcn/ui
lib/
  supabase/            client browser, server, admin, proxy
  auth.ts              session dan otorisasi
  validation.ts        schema Zod
  upload-client.ts     upload Storage dengan progres
  image-client.ts      kompresi gambar di browser
services/              query baca dan data admin
supabase/
  migrations/          migration SQL terpisah
  apply-all.sql        migration lengkap untuk SQL Editor
  verify-schema.sql    pemeriksaan objek database
  seed-admin.sql       promosi admin pertama
types/                 tipe database dan domain
tests/                 unit dan end-to-end
```

## Keamanan

- RLS aktif pada seluruh tabel aplikasi.
- Pengguna hanya dapat membaca dan mengubah baris miliknya.
- Role admin tidak dipercaya dari frontend. Setiap server action memanggil `requireAdminAction`, dan database memakai `is_admin()` serta RLS.
- Column privilege mencegah pengguna mengubah `role` pada profil.
- Trigger database menolak perubahan role di luar jalur admin yang diizinkan.
- Fungsi pembuatan chapter berjalan atomik. Jika penyimpanan chapter gagal, file yang baru diunggah dibersihkan.
- Upload divalidasi di browser dan server: tipe MIME, ukuran, decoding gambar, kompresi WebP, dan batas bucket.
- Komentar dirender sebagai teks, bukan HTML, sehingga tidak ada eksekusi HTML dari input pengguna.
- API mutasi memeriksa origin dan memakai rate limit per instance.
- CSP memakai nonce per request. Header keamanan lain diatur di `next.config.ts`.
- Secret key tidak pernah dikirim ke browser dan tidak masuk bundle client.

Catatan: rate limit di memori bersifat per instance server. Untuk skala besar, pindahkan ke Redis atau tabel rate limit terpusat.

## Pengujian

```bash
npm run lint
npm run typecheck
npm run test
npm run build
npm run test:e2e
npm run db:verify
```

`npm run verify` menjalankan lint, type check, unit test, dan build.

Playwright memakai Microsoft Edge yang terpasang di Windows. Untuk CI, jalankan `npx playwright install --with-deps chromium` dan ubah channel di `playwright.config.ts` bila perlu.

Lihat [docs/TESTING.md](docs/TESTING.md) untuk matriks pengujian manual dan otomatis.

## Aplikasi Android

APK MANGAKU tersedia di:

```text
public/downloads/MANGAKU-v1.1.0.apk
```

Setelah online, pengguna dapat mengunduhnya dari:

```text
https://mangaku-iota.vercel.app/download
```

APK 1.1.0 memakai shell WebView native, loading screen MANGAKU, dan halaman error dengan tombol Coba lagi. Tidak ada toolbar Chrome atau Custom Tabs. Package `com.mangaku.reader` dan signing key sama dengan versi 1.0.0, sehingga dapat dipasang sebagai pembaruan. Detail build ada di [docs/ANDROID.md](docs/ANDROID.md).

## Katalog MangaDex

Halaman `/explore` memiliki pilihan sumber **Katalog lokal** dan **MangaDex**. Beranda juga menampilkan koleksi online yang chapter-nya dapat dibaca.

- Metadata eksternal di-cache ke tabel Supabase yang sudah ada.
- Gambar chapter diproksikan melalui `/api/mangadex/image`, tidak di-hotlink.
- Kredit MangaDex dan scanlation group ditampilkan di halaman yang relevan.
- Tidak ada tabel baru dan tidak ada migrasi database.
- Jika MangaDex gagal, katalog lokal dan cache metadata tetap dapat digunakan.

Detail endpoint, aturan penggunaan, cache, rate limit, dan batasan ada di [docs/MANGADEX.md](docs/MANGADEX.md).

## Deployment

Panduan lengkap ada di [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md). Ringkasnya:

1. Deploy ke Vercel.
2. Tambahkan environment variable yang sama.
3. Set `NEXT_PUBLIC_SITE_URL` ke domain produksi.
4. Perbarui URL Auth di Supabase.
5. Jalankan smoke test produksi.
6. Pastikan secret key hanya tersedia sebagai environment server.

## Backup

- Aktifkan backup harian di Supabase sesuai paket project.
- Ekspor database dengan `pg_dump` dari connection string Supabase.
- Cadangkan bucket Storage secara berkala.
- Simpan migration di Git dan uji restore di project staging.

Detail perintah ada di [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md#backup-dan-restore).

## Verifikasi

Per 13 November 2026, status pengujian yang sudah dijalankan:

- `npm run db:verify`: 23/23 pemeriksaan lulus.
- `npm run typecheck`: lulus.
- `npm run lint`: lulus tanpa error atau warning.
- `npm run test`: 23 unit test lulus.
- `npm run test:e2e`: 11 lulus, 1 dilewati karena khusus mobile.
- `npm run build`: lulus.
- Alur MangaDex diuji di produksi: 48 kartu katalog, pencarian gabungan, 16 chapter, 20 gambar reader, chapter berikutnya, error gambar, retry, serta progres dan riwayat Supabase.
- APK 1.1.0: build, signature v2, package, versi, manifest, dan tidak ada kelas TWA atau Custom Tabs. Uji runtime perangkat belum dijalankan karena tidak ada perangkat atau emulator yang siap di mesin ini.
- Uji manual live: admin login, CRUD manga, upload cover, upload chapter 4 halaman dan 1 halaman, reader webtoon dan paged, progres, bookmark, rating, komentar, moderasi, notifikasi, role guard, RLS dua akun, avatar, mobile, dan service worker PWA.
- Pengiriman email nyata tertunda oleh rate limit email Supabase. Konfigurasi SMTP diperlukan sebelum uji verifikasi email dan reset kata sandi di production.

Data QA sudah dihapus. Schema public saat ini berisi 1 akun admin dan 1 judul MangaDex yang tersimpan sebagai cache metadata, dengan 16 chapter. Genre lokal dan tag MangaDex tersedia. Tidak ada akun QA yang tersisa.

## Lisensi dan konten

Kode aplikasi boleh dikembangkan sesuai kebutuhan pemilik project. Hak atas manga, manhwa, manhua, komik, cover, dan halaman chapter tetap milik pencipta serta penerbitnya. Admin bertanggung jawab memastikan setiap judul yang diunggah memiliki izin atau dasar penerbitan yang sah.
