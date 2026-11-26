import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Kebijakan privasi",
  description: "Data apa yang disimpan MANGAKU dan bagaimana data tersebut digunakan.",
};

export default function PrivacyPage() {
  return (
    <article className="container-page max-w-3xl py-10 sm:py-14">
      <p className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
        <span className="h-px w-7 bg-primary" aria-hidden="true" />
        Informasi
      </p>
      <h1 className="mt-3 font-display text-4xl font-semibold leading-tight sm:text-5xl">
        Kebijakan privasi
      </h1>
      <p className="mt-3 text-sm text-muted-foreground">Terakhir diperbarui: 12 November 2026</p>

      <div className="mt-8 space-y-8 border-t border-border pt-6 text-sm leading-relaxed">
        <section>
          <h2 className="font-display text-2xl font-semibold">Data yang disimpan</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-muted-foreground">
            <li>Email dan kata sandi terenkripsi yang dikelola Supabase Auth.</li>
            <li>Username, nama tampilan, foto profil, dan role akun.</li>
            <li>Bookmark, status rak, progres halaman, dan riwayat bacaan.</li>
            <li>Rating, komentar, laporan, dan notifikasi chapter.</li>
            <li>Catatan kunjungan harian yang tidak menyimpan nama atau alamat IP di database.</li>
          </ul>
        </section>

        <section>
          <h2 className="font-display text-2xl font-semibold">Cara data digunakan</h2>
          <p className="mt-3 text-muted-foreground">
            Data dipakai untuk menjalankan akun, menyimpan progres, menampilkan perpustakaan,
            menghitung pembaca unik, memoderasi komentar, dan mengirim pemberitahuan chapter baru.
            Kami tidak menjual data pembaca.
          </p>
        </section>

        <section>
          <h2 className="font-display text-2xl font-semibold">Penyimpanan dan keamanan</h2>
          <p className="mt-3 text-muted-foreground">
            Database, autentikasi, dan gambar disimpan pada proyek Supabase yang dikendalikan
            pengelola instalasi. Row Level Security membatasi akses sehingga pembaca hanya dapat
            mengubah data miliknya. Kunci rahasia server tidak dikirim ke browser.
          </p>
        </section>

        <section>
          <h2 className="font-display text-2xl font-semibold">Cookie dan penyimpanan lokal</h2>
          <p className="mt-3 text-muted-foreground">
            Cookie dipakai untuk sesi autentikasi dan penanda pembaca unik harian. Penyimpanan lokal
            browser dipakai untuk pilihan tema dan pengaturan reader. Data ini tidak dipakai untuk
            iklan pihak ketiga.
          </p>
        </section>

        <section>
          <h2 className="font-display text-2xl font-semibold">Kontrol pembaca</h2>
          <p className="mt-3 text-muted-foreground">
            Anda dapat menghapus bookmark, riwayat baca, komentar, dan foto profil dari aplikasi.
            Penghapusan akun beserta data terkait dilakukan oleh pengelola instalasi melalui
            dashboard Supabase setelah permintaan diverifikasi.
          </p>
        </section>

        <section>
          <h2 className="font-display text-2xl font-semibold">Hak cipta karya</h2>
          <p className="mt-3 text-muted-foreground">
            Komik, manga, manhwa, dan manhua yang tampil tetap milik pencipta serta penerbitnya.
            Pengelola instalasi bertanggung jawab memastikan hak untuk menerbitkan setiap judul.
            Lihat{" "}
            <Link href="/terms" className="text-primary link-underline">
              ketentuan penggunaan
            </Link>
            .
          </p>
        </section>
      </div>
    </article>
  );
}
