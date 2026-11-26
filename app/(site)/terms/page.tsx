import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Ketentuan penggunaan",
  description: "Aturan penggunaan akun, komentar, dan konten di MANGAKU.",
};

export default function TermsPage() {
  return (
    <article className="container-page max-w-3xl py-10 sm:py-14">
      <p className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
        <span className="h-px w-7 bg-primary" aria-hidden="true" />
        Informasi
      </p>
      <h1 className="mt-3 font-display text-4xl font-semibold leading-tight sm:text-5xl">
        Ketentuan penggunaan
      </h1>
      <p className="mt-3 text-sm text-muted-foreground">Berlaku untuk seluruh pengguna akun.</p>

      <div className="mt-8 space-y-8 border-t border-border pt-6 text-sm leading-relaxed">
        <section>
          <h2 className="font-display text-2xl font-semibold">Akun</h2>
          <p className="mt-3 text-muted-foreground">
            Satu akun dipakai untuk satu orang. Jaga kerahasiaan kata sandi dan jangan membagikan
            akses akun. Anda bertanggung jawab atas aktivitas yang terjadi melalui akun Anda.
          </p>
        </section>

        <section>
          <h2 className="font-display text-2xl font-semibold">Konten dan hak cipta</h2>
          <p className="mt-3 text-muted-foreground">
            Karya yang diterbitkan di platform ini tetap milik pemegang haknya. Pengelola instalasi
            wajib memiliki izin atau dasar yang sah untuk menerbitkan gambar dan informasi judul.
            Pembaca dilarang menyalin lalu menyebarluaskan chapter untuk tujuan komersial tanpa izin.
          </p>
        </section>

        <section>
          <h2 className="font-display text-2xl font-semibold">Komentar dan laporan</h2>
          <p className="mt-3 text-muted-foreground">
            Komentar harus relevan dan tidak memuat spam, ujaran kebencian, ancaman, data pribadi
            orang lain, atau tautan berbahaya. Admin dapat menyembunyikan atau menghapus komentar
            yang melanggar. Laporan palsu yang berulang dapat membatasi akses akun.
          </p>
        </section>

        <section>
          <h2 className="font-display text-2xl font-semibold">Ketersediaan layanan</h2>
          <p className="mt-3 text-muted-foreground">
            Katalog dapat berubah, chapter dapat ditarik oleh pemegang hak, dan pemeliharaan dapat
            menyebabkan gangguan sementara. Aplikasi berusaha menyimpan progres, tetapi tidak
            menjamin ketersediaan tanpa henti.
          </p>
        </section>

        <section>
          <h2 className="font-display text-2xl font-semibold">Perubahan ketentuan</h2>
          <p className="mt-3 text-muted-foreground">
            Ketentuan dapat diperbarui ketika fitur atau kewajiban hukum berubah. Versi terbaru
            selalu tersedia di halaman ini. Penggunaan berkelanjutan berarti Anda menerima versi
            yang berlaku.
          </p>
        </section>

        <section>
          <h2 className="font-display text-2xl font-semibold">Data dan privasi</h2>
          <p className="mt-3 text-muted-foreground">
            Pengelolaan data dijelaskan pada{" "}
            <Link href="/privacy" className="text-primary link-underline">
              kebijakan privasi
            </Link>
            .
          </p>
        </section>
      </div>
    </article>
  );
}
