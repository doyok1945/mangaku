# Deployment dan operasi

## 1. Persiapan project Supabase

Project yang dipakai:

```text
https://kxwjxzgmkajpduktnyuk.supabase.co
```

Langkah:

1. Jalankan `supabase/apply-all.sql` di SQL Editor.
2. Jalankan `supabase/verify-schema.sql` sampai tidak ada exception.
3. Atur Authentication > URL Configuration.
4. Perbarui template email konfirmasi dan reset.
5. Buat admin pertama dengan `supabase/seed-admin.sql`.

Redirect URL yang perlu didaftarkan:

```text
http://localhost:3000/auth/callback
https://domain-produksi.com/auth/callback
https://preview-domain.vercel.app/auth/callback
```

Jangan memakai wildcard domain yang tidak Anda kendalikan.

Atur SMTP kustom di Authentication > SMTP Settings. Layanan email bawaan Supabase memiliki batas pengiriman yang rendah, dan pengujian di project ini pernah mencapai `over_email_send_rate_limit`. Tanpa SMTP yang layak, verifikasi email dan reset kata sandi tidak dapat diandalkan di production.

## 2. Environment variable Vercel

Tambahkan di Project Settings > Environment Variables:

| Nama | Nilai | Lingkungan |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | `https://kxwjxzgmkajpduktnyuk.supabase.co` | Production, Preview, Development |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | publishable key | Production, Preview, Development |
| `SUPABASE_SECRET_KEY` | secret key baru | Production dan Preview, server only |
| `NEXT_PUBLIC_SITE_URL` | `https://domain-produksi.com` | Production |

Untuk preview deployment, gunakan environment `NEXT_PUBLIC_SITE_URL` yang sesuai dengan URL preview, atau batasi pengujian autentikasi ke domain produksi. Jangan memakai secret key development di production.

Tandai `SUPABASE_SECRET_KEY` sebagai sensitive. Jangan menambahkan prefiks `NEXT_PUBLIC_` pada secret.

## 3. Vercel

Pengaturan yang disarankan:

- Framework Preset: Next.js
- Install Command: `npm install`
- Build Command: `npm run build`
- Output Directory: default `.next`
- Node.js Version: 22.x
- Region: pilih region terdekat dengan pengguna dan project Supabase, misalnya Singapore.

Build script memakai `next build --webpack`. Ini menjaga build tetap stabil di Windows dan kompatibel dengan Vercel.

Setelah deploy:

1. Buka domain produksi.
2. Periksa `/manifest.webmanifest` mengembalikan `200`.
3. Periksa tidak ada error console.
4. Daftarkan akun uji baru.
5. Verifikasi email.
6. Uji bookmark, reader, progres, komentar, dan admin.
7. Jalankan `npm run db:verify` dengan environment produksi dari mesin lokal.

## 4. PWA

PWA memerlukan HTTPS. Vercel menyediakan HTTPS otomatis.

- Manifest: `/manifest.webmanifest`
- Service worker: `/sw.js`
- Ikon: `/icons/icon-192.png`, `/icons/icon-512.png`, `/icons/icon-maskable-512.png`
- Halaman offline: `/offline`

Service worker hanya aktif pada production build. Uji instalasi dari Chrome atau Edge di domain HTTPS. Di iOS, gunakan Safari > Bagikan > Tambah ke Layar Utama.

## 5. Hardening produksi

- Pastikan RLS aktif di semua tabel. Jalankan `supabase/verify-schema.sql`.
- Pastikan bucket `user-avatars` tidak publik.
- Batasi redirect URL Auth ke domain yang Anda kontrol.
- Aktifkan email confirmation.
- Aktifkan rate limit Auth di Supabase.
- Jangan pernah memakai secret key di kode client.
- Rotasi secret key jika pernah bocor, lalu perbarui Vercel dan `.env.local`.
- Aktifkan log dan alert Supabase.
- Tinjau laporan pembaca secara berkala.
- Cadangkan database dan Storage sebelum migration besar.
- Uji restore di staging, bukan langsung di production.

## 6. Backup database

### Opsi dashboard

Gunakan Supabase Dashboard > Database > Backups. Ketersediaan backup otomatis dan point-in-time recovery bergantung pada paket project. Unduh backup sebelum perubahan besar.

### Opsi pg_dump

Ambil connection string dari Supabase Dashboard > Connect. Gunakan session pooler atau direct connection yang mendukung `pg_dump`.

```bash
export SUPABASE_DB_URL='postgresql://...'
pg_dump "$SUPABASE_DB_URL" \
  --no-owner \
  --no-privileges \
  --format=custom \
  --file="mangaku-$(date +%Y%m%d).dump"
```

Jangan menulis connection string ke file repository. Simpan password di password manager.

Restore hanya ke project staging terlebih dahulu:

```bash
createdb mangaku_restore
pg_restore --no-owner --no-privileges \
  --dbname="postgresql://localhost/mangaku_restore" \
  mangaku-20261112.dump
```

Setelah restore, jalankan `supabase/verify-schema.sql` di database hasil restore.

### Backup Storage

Cadangkan bucket `manga-covers`, `manga-pages`, dan `user-avatars` secara berkala. Gunakan Supabase CLI, dashboard, atau akses S3-compatible jika tersedia pada paket project. Uji bahwa file hasil backup dapat dibuka, bukan hanya melihat jumlah file.

## 7. Rotasi kunci

Jika secret key bocor:

1. Buat secret key baru di Supabase Dashboard.
2. Perbarui environment Vercel dan `.env.local`.
3. Hapus key lama.
4. Redeploy.
5. Periksa log akses yang tidak wajar.
6. Rotasi juga publishable key bila ada indikasi penyalahgunaan.

Publishable key memang dirancang untuk browser, tetapi tetap batasi akses melalui RLS dan bucket policy. Jangan menganggap publishable key sebagai izin admin.

## 8. Rollback

- Kode: gunakan fitur rollback deployment Vercel ke deployment sebelumnya.
- Database: jangan rollback dengan menghapus tabel produksi. Restore ke project staging, verifikasi, lalu buat migration perbaikan.
- Storage: jangan hapus bucket saat rollback. Perbaiki policy atau object tertentu.

## 9. Checklist sebelum go-live

- [ ] `npm run verify` lulus.
- [ ] `npm run test:e2e` lulus pada production build.
- [ ] `npm run db:verify` lulus dengan key produksi.
- [ ] Auth URL dan template email sudah benar.
- [ ] Admin pertama sudah dibuat.
- [ ] Minimal satu manga dan satu chapter nyata sudah diunggah.
- [ ] Cover dan halaman tampil dari Storage.
- [ ] Bookmark dan progres tersimpan setelah login.
- [ ] RLS diuji dengan dua akun berbeda.
- [ ] Halaman admin menolak akun bukan admin.
- [ ] PWA dapat dipasang.
- [ ] Backup database dan Storage sudah dibuat.
- [ ] Domain, privasi, dan ketentuan sudah ditinjau pemilik project.
