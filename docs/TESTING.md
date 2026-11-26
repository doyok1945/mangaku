# Pengujian

## Perintah otomatis

```bash
npm run lint
npm run typecheck
npm run test
npm run build
npm run test:e2e
npm run db:verify
```

`npm run verify` menjalankan lint, type check, unit test, dan build secara berurutan.

### Unit test

Vitest menguji:

- pembuatan slug;
- format nomor chapter dan route desimal;
- keamanan redirect `next`;
- pembersihan input pencarian;
- rate limit;
- direktif CSP;
- slug eksternal MangaDex;
- validasi host dan path proxy gambar;
- mapping status dan jenis MangaDex.

### End-to-end

Playwright memakai Microsoft Edge yang terpasang. Konfigurasi menjalankan server production pada port 3100.

Test yang tersedia:

- halaman publik memuat tanpa error console;
- tidak ada overflow horizontal;
- tema gelap dan terang dapat diganti;
- dialog pencarian terbuka, fokus pada input, dan tertutup dengan Escape;
- navigasi mobile memiliki tujuan nyata;
- form login memiliki label dan tombol lihat kata sandi;
- manifest PWA berisi ikon yang dibutuhkan.

Test database live membutuhkan kunci Supabase dan migration yang sudah diterapkan.

Hasil terakhir:

```text
npm run db:verify   23/23 lulus
npm run typecheck   lulus
npm run lint        lulus tanpa error atau warning
npm run test        23/23 lulus
npm run test:e2e    11 lulus, 1 dilewati (khusus mobile)
npm run build       lulus
```

Pengujian MangaDex di produksi pada 13 November 2026:

```text
Katalog MangaDex       48 kartu
Pencarian gabungan     7 hasil untuk "fireworks"
Detail eksternal       16 chapter dapat dibaca
Reader                 20 gambar, urutan benar
Chapter berikutnya     berhasil
Gambar gagal + retry   berhasil
Progres, bookmark,
riwayat Supabase       berhasil
Overflow horizontal    tidak ada
Error console          tidak ada
```

## Matriks pengujian manual

Diuji pada 12 November 2026 dengan akun, manga, chapter, gambar, bookmark, rating, komentar, notifikasi, dan progres QA. Seluruh data QA dihapus setelah pengujian.

| No | Pemeriksaan | Cara | Hasil |
| --- | --- | --- | --- |
| 1 | Koneksi Supabase | `npm run db:verify` | Lulus 23/23 |
| 2 | Register | Validasi form, markup, dan halaman verifikasi | Lulus validasi; pengiriman email tertunda rate limit |
| 3 | Login | Masuk dengan akun terkonfirmasi | Lulus |
| 4 | Logout | Menu akun > Keluar | Lulus |
| 5 | Session | Refresh dan navigasi setelah login | Lulus |
| 6 | Data manga | Beranda dan detail memakai data Supabase | Lulus dengan data QA |
| 7 | Pencarian | Cari judul di header, debounce, tutup Escape | Lulus |
| 8 | Filter genre | Jelajah filter genre Action | Lulus |
| 9 | Detail manga | Chapter, metadata, rating, komentar | Lulus |
| 10 | Reader | Webtoon, paged, daftar halaman, lompat halaman | Lulus |
| 11 | Storage | Cover dan halaman tampil dari bucket | Lulus |
| 12 | Bookmark | Simpan, hapus, simpan ulang | Lulus |
| 13 | Reading progress | Ganti halaman, simpan, muncul di lanjutkan | Lulus |
| 14 | Reading history | Riwayat dan tombol lanjutkan | Lulus |
| 15 | Upload admin | Cover dan 4 halaman | Lulus |
| 16 | Chapter admin | Pratinjau, urutan, hapus halaman, hapus chapter | Lulus |
| 17 | Hak akses admin | Akun non-admin dibelokkan dari `/admin` | Lulus |
| 18 | RLS | Dua akun tidak dapat saling membaca progres/bookmark | Lulus |
| 19 | Mobile | 390 px, beranda, detail, reader, jelajah | Lulus tanpa overflow |
| 20 | Desktop | 1280 dan 1440 px | Lulus |
| 21 | PWA | Service worker terdaftar di production | Lulus |
| 21a | APK Android | APK 1.1.0 WebView, signature v2, package, minSdk | Lulus verifikasi build |
| 21b | Loading screen | Logo, partikel, progress, fade ke WebView | Menunggu uji perangkat |
| 21c | Error APK | Tanpa internet, timeout, server 5xx, retry | Menunggu uji perangkat |
| 22 | Keyboard | Escape dialog, fokus input, panah reader | Lulus sebagian otomatis |
| 23 | Avatar | Upload, signed URL, hapus | Lulus |
| 24 | Moderasi | Sembunyikan dan tampilkan komentar | Lulus |
| 25 | Notifikasi | Chapter baru masuk ke akun yang menyimpan judul | Lulus |
| 26 | Role guard | Admin tidak dapat mengubah role sendiri | Lulus |
| 27 | Hapus manga | Data dan file Storage terhapus | Lulus |
| 28 | Katalog MangaDex | 48 kartu tampil di `/explore?source=mangadex` | Lulus |
| 29 | Pencarian gabungan | Hasil lokal dan MangaDex tampil di dialog | Lulus |
| 30 | Detail MangaDex | 16 chapter dapat dibaca diimpor ke cache | Lulus |
| 31 | Reader MangaDex | 20 gambar chapter dimuat berurutan lewat proxy | Lulus |
| 32 | Navigasi chapter | Chapter berikutnya membuka chapter 2 | Lulus |
| 33 | Gambar gagal | Pesan per halaman dan tombol coba lagi | Lulus |
| 34 | Progres eksternal | Progres, bookmark, dan riwayat tersimpan ke Supabase | Lulus |
| 35 | Proxy gambar | Host asing dan HTTP ditolak, host MangaDex diterima | Lulus |

### Catatan email

Pengujian signup dengan domain `.test` ditolak Supabase sebagai email tidak valid. Percobaan dengan `example.com` mencapai `over_email_send_rate_limit`. Form, validasi, halaman verifikasi, callback, dan session login sudah diuji memakai akun yang dikonfirmasi lewat Admin API. Sebelum production, konfigurasikan SMTP kustom dan ulangi pengujian email konfirmasi serta reset kata sandi dengan kotak masuk nyata.

## Uji RLS dua akun

Setelah dua akun nyata tersedia:

1. Akun A menyimpan bookmark dan membaca satu chapter.
2. Akun B login di browser lain.
3. Pastikan bookmark A tidak muncul di akun B.
4. Coba ubah role akun A dari request client. Harus gagal.
5. Coba akses `/admin` dengan akun A non-admin. Harus diarahkan keluar.
6. Promosikan akun A menjadi admin melalui akun admin.
7. Pastikan akun A dapat membuka `/admin`.
8. Pastikan admin tidak dapat mengubah role dirinya sendiri.
9. Hapus bookmark dan komentar A. Pastikan data B tidak berubah.
10. Periksa log Supabase untuk error policy yang tidak terduga.

Jika memungkinkan, uji juga melalui REST langsung dengan publishable key. Jangan memakai secret key di browser.

## Uji upload chapter

1. Pilih manga nyata.
2. Masukkan nomor chapter baru.
3. Pilih minimal tiga gambar.
4. Ubah urutan dengan tombol naik dan turun.
5. Hapus satu gambar sebelum upload.
6. Terbitkan dan amati progres per halaman.
7. Pastikan chapter hanya muncul satu kali.
8. Buka reader dan cocokkan urutan halaman.
9. Ulangi dengan nomor chapter yang sudah ada. Proses harus gagal tanpa menimpa chapter lama.
10. Hapus satu halaman dari halaman kelola chapter. Nomor halaman setelahnya harus rapat kembali.
11. Hapus chapter. File Storage harus ikut terhapus.

## Uji reader

- Webtoon vertikal: gambar tidak terpotong, lazy loading, progres mengikuti halaman yang terlihat.
- Mode halaman: satu halaman, dua halaman di layar lebar, arah kiri ke kanan dan kanan ke kiri.
- Keyboard: panah, spasi, F, Escape.
- Swipe pada layar sentuh.
- Daftar halaman dan lompat ke halaman tertentu.
- Lebar gambar dan kecerahan.
- Fullscreen.
- Chapter sebelumnya dan selanjutnya.
- Kembali ke detail manga.
- Progress tersimpan setelah menunggu, berpindah halaman, dan menutup tab.
- Guest dapat membaca, tetapi progres tidak tersimpan sampai masuk.

## Uji aksesibilitas

- Semua kontrol dapat dicapai dengan Tab.
- Fokus terlihat pada tema gelap dan terang.
- Dialog dapat ditutup dengan Escape.
- Setiap input memiliki label yang terlihat atau label aksesibel.
- Tombol ikon memiliki `aria-label`.
- Kontras teks memenuhi WCAG AA.
- Tidak ada overflow pada zoom 200 persen.
- `prefers-reduced-motion` mematikan animasi non-esensial.
- Gambar memiliki alt yang bermakna.

## Uji performa

- Beranda memakai data cache dengan revalidasi 60 detik.
- Chapter besar memakai gambar lazy loading di mode webtoon.
- Mode halaman hanya merender halaman aktif dan preload halaman berikutnya.
- Tidak ada query manga berulang untuk setiap kartu.
- Upload dikompresi menjadi WebP di browser sebelum dikirim.
- Gambar Storage memakai Next Image untuk cover dan `loading="lazy"` untuk halaman.
- Ukur Core Web Vitals hanya dengan data lapangan atau Lighthouse yang benar-benar dijalankan. Jangan menulis skor yang belum diukur.
