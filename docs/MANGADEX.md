# Integrasi MangaDex

MANGAKU memakai [MangaDex API](https://api.mangadex.org/docs/) sebagai sumber katalog online. Integrasi ini hanya menambah katalog dan reader eksternal. Autentikasi, dashboard admin, tema, dan katalog lokal tidak diganti.

## Aturan yang dipatuhi

MangaDex mengizinkan API publik dengan syarat:

- MangaDex dikreditkan.
- Scanlation group dikreditkan saat chapter dapat dibaca.
- Tidak ada iklan atau layanan berbayar di aplikasi.
- Permintaan API memakai `User-Agent` yang jujur.
- Gambar tidak di-hotlink. Semua gambar MangaDex masuk melalui proxy server MANGAKU.
- Permintaan gambar diproksikan dari server, bukan dari browser pengguna.

Kredit MangaDex tampil di footer, halaman detail eksternal, dan katalog online. Nama scanlation group tampil pada judul chapter dan halaman baca.

MANGAKU tidak menyalin gambar chapter ke Supabase Storage. Yang disimpan di Supabase hanya metadata manga, chapter, dan genre untuk cache.

## Endpoint yang digunakan

Basis API:

```text
https://api.mangadex.org
```

| Fungsi | Endpoint |
| --- | --- |
| Pencarian dan daftar manga | `GET /manga` |
| Detail manga | `GET /manga/{id}` |
| Daftar chapter | `GET /manga/{id}/feed` |
| Detail chapter dan group | `GET /chapter/{id}` |
| Halaman chapter | `GET /at-home/server/{id}` |
| Daftar tag genre | `GET /manga/tag` |

Parameter utama:

```text
includes[]=cover_art
includes[]=author
includes[]=artist
includes[]=scanlation_group
contentRating[]=safe
contentRating[]=suggestive
translatedLanguage[]=id
translatedLanguage[]=en
order[followedCount]=desc
order[latestUploadedChapter]=desc
order[readableAt]=desc
```

Chapter yang tidak memiliki halaman, atau hanya berisi tautan resmi penerbit, tidak dimasukkan ke daftar chapter yang dapat dibaca.

## Alur data

1. Beranda menampilkan delapan judul yang memiliki chapter bacaan melalui feed chapter terbaru.
2. Katalog MangaDex memakai pencarian, filter status, jenis, genre, dan urutan yang sudah ada di halaman `/explore`.
3. Saat detail dibuka, metadata manga dan chapter disinkronkan ke tabel Supabase yang sudah ada:
   - `mangas`
   - `chapters`
   - `genres`
   - `manga_genres`
4. Judul eksternal memakai slug `md-<uuid MangaDex>`. Gambar sampul disimpan sebagai URL proxy, bukan URL hotlink.
5. Reader mengambil daftar halaman langsung dari MangaDex@Home saat chapter dibuka, lalu memproksikan setiap gambar melalui `/api/mangadex/image`.
6. Progres, bookmark, komentar, dan rating memakai tabel Supabase yang lama karena manga sudah memiliki baris lokal hasil cache.

Tidak ada migrasi database baru. Tidak ada tabel lama yang dihapus atau diubah strukturnya.

## Environment variable

Variabel wajib tetap sama:

```text
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
SUPABASE_SECRET_KEY
NEXT_PUBLIC_SITE_URL
```

Variabel opsional:

```text
MANGADEX_USER_AGENT=MANGAKU/1.0 (+https://mangaku-iota.vercel.app)
```

Jika kosong, server memakai:

```text
MANGAKU/1.0 (+<NEXT_PUBLIC_SITE_URL>)
```

Tidak ada token MangaDex yang diperlukan. `MANGADEX_USER_AGENT` bukan rahasia dan hanya dipakai di server.

## Cache, timeout, dan rate limit

- Semua request MangaDex memiliki timeout 8 detik.
- Request 429 dan 5xx dicoba ulang maksimal dua kali dengan jeda yang menghormati `Retry-After` atau `X-RateLimit-Retry-After`.
- Request API diantrikan dengan jarak 250 ms agar tidak melewati batas sekitar 5 request per detik.
- Metadata manga di-cache lewat `fetch` Next.js dan cache Supabase selama 10 menit.
- Metadata yang sudah tersimpan tetap dapat dibuka jika MangaDex sedang gagal.
- Gambar disajikan dengan `Cache-Control` satu hari di browser dan tujuh hari di CDN.
- Proxy gambar hanya menerima HTTPS dari domain MangaDex dan hanya path `/covers/`, `/data/`, atau `/data-saver/`.
- Import metadata dibatasi 20 permintaan per menit per IP.

## Fallback dan error

- Jika MangaDex tidak dapat dihubungi, katalog lokal tetap tampil.
- Halaman katalog online menampilkan status error dan tombol coba lagi.
- Detail eksternal menampilkan panel error jika metadata belum pernah di-cache dan API gagal.
- Jika metadata sudah tersimpan, detail tetap dapat dibuka dari cache.
- Reader menampilkan pesan per halaman jika gambar gagal dimuat, lengkap dengan tombol coba lagi.
- Chapter tanpa gambar menampilkan pesan yang jelas, bukan halaman kosong tanpa keterangan.

## Batasan

- Bahasa chapter yang diambil adalah Indonesia dan Inggris.
- Hanya judul dengan rating `safe` dan `suggestive` yang diambil. `erotica` dan `pornographic` tidak diminta.
- Judul resmi yang hanya menyediakan tautan penerbit akan tampil tanpa chapter yang dapat dibaca.
- Reader online membutuhkan koneksi internet.
- Kredit group berasal dari metadata chapter MangaDex.
- Jika scanlation group meminta kontennya dihapus, hapus chapter terkait dari cache Supabase atau sembunyikan judulnya. Kebijakan MangaDex mewajibkan permintaan tersebut dihormati.

## File utama

```text
lib/mangadex.ts
services/mangadex.ts
app/api/mangadex/image/route.ts
components/external-catalog-section.tsx
components/external-manga-unavailable.tsx
app/(site)/explore/page.tsx
app/(site)/manga/[slug]/page.tsx
app/read/[slug]/[chapter]/page.tsx
components/reader/reader-shell.tsx
app/api/search/route.ts
components/search-dialog.tsx
```

## Pengujian

Unit test helper:

```powershell
npm run test
```

Alur manual yang sudah diuji:

1. Katalog MangaDex memuat 48 kartu pada viewport Android.
2. Pencarian gabungan mengembalikan hasil MangaDex.
3. Detail judul mengimpor 16 chapter yang dapat dibaca.
4. Reader memuat 20 halaman berurutan melalui proxy.
5. Tombol chapter berikutnya membuka chapter 2.
6. Gambar yang gagal dimuat menampilkan tombol coba lagi dan berhasil setelah retry.
7. Progres, bookmark, dan riwayat tersimpan ke Supabase untuk pengguna login.
8. Tidak ada overflow horizontal pada katalog dan reader.
9. Tidak ada error console pada alur katalog, detail, dan reader.
