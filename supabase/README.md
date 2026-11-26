# Supabase untuk MANGAKU

## Urutan menjalankan

1. Buka Supabase Dashboard > SQL Editor.
2. Jika project sudah memiliki tabel, jalankan `preflight.sql` dan periksa hasilnya.
3. Buat backup project jika sudah ada data production.
4. Jalankan seluruh isi `apply-all.sql`. Tabel lama akan dipindahkan ke schema `legacy`, bukan dihapus.
5. Jalankan `verify-schema.sql`.
6. Daftarkan akun admin melalui aplikasi.
7. Verifikasi email akun tersebut.
8. Ubah email pada `seed-admin.sql`, lalu jalankan di SQL Editor.
9. Jalankan `npm run db:verify` dari mesin lokal.

## Isi migration

- `archive-legacy.sql`: memindahkan tabel lama ke schema privat `legacy` tanpa menghapus baris.
- `0001_schema.sql`: tabel, enum, index, constraint, dan komentar.
- `0002_functions.sql`: function, trigger, profil otomatis, role guard, rating, notifikasi, kunjungan.
- `0003_rls.sql`: RLS, policy, column privilege, dan grant.
- `0004_storage.sql`: bucket dan policy Storage.
- `0005_seed_genres.sql`: genre umum.
- `0006_workflows.sql`: function atomik untuk chapter, progres, statistik admin, dan rekomendasi.

`apply-all.sql` adalah gabungan seluruh file tersebut dalam satu transaksi.

## Catatan keamanan

- Jangan menaruh secret key di SQL Editor, browser, atau repository.
- `seed-admin.sql` hanya mengubah role akun yang sudah ada.
- `apply-all.sql` tidak menghapus tabel atau baris lama pada project kosong.
- Jika tabel dengan nama sama tetapi struktur berbeda sudah ada, hentikan proses dan sesuaikan migration. Jangan menjalankan `drop table`.
- Bucket `user-avatars` privat. Cover dan halaman chapter publik karena memang konten katalog.
- Storage policy admin memakai `public.is_admin()`, bukan nilai role dari frontend.

## Pemeriksaan manual di SQL Editor

```sql
select tablename, rowsecurity
from pg_tables
where schemaname = 'public'
order by tablename;

select schemaname, tablename, policyname, cmd, roles
from pg_policies
where schemaname in ('public', 'storage')
order by schemaname, tablename, policyname;

select id, public, file_size_limit, allowed_mime_types
from storage.buckets
where id in ('manga-covers', 'manga-pages', 'user-avatars');
```

## Jika migration gagal

Transaksi akan rollback. Baca pesan error, bandingkan kolom dengan `preflight.sql`, lalu perbaiki di file migration. Jangan menjalankan ulang potongan SQL secara acak karena dapat meninggalkan objek setengah jadi.

Jika project sudah berisi data produksi, buat backup terlebih dahulu dan uji migration di project staging.
