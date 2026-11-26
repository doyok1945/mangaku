import type { Metadata } from "next";
import Link from "next/link";
import { DeviceMobile, DownloadSimple, ShieldCheck } from "@phosphor-icons/react/dist/ssr";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Aplikasi Android",
  description: "Unduh APK resmi MANGAKU untuk Android 7.0 ke atas.",
};

const checksum = "18F7165E3CD7C88961DD26E35D48FAA1A29A59EAE7210A07A3FB27D672D27C78";

export default function DownloadPage() {
  return (
    <div className="container-page max-w-4xl py-10 sm:py-14">
      <div className="grid gap-8 lg:grid-cols-[1fr_18rem] lg:items-start">
        <div>
          <p className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <span className="h-px w-7 bg-primary" aria-hidden="true" />
            Aplikasi Android
          </p>
          <h1 className="mt-3 font-display text-4xl font-semibold leading-tight sm:text-5xl">
            MANGAKU di ponsel Anda
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            APK 1.1.0 memakai shell Android native dengan loading screen dan halaman error
            MANGAKU. Aplikasi membuka website langsung di WebView, tanpa address bar, tombol
            Share, atau menu Chrome. Katalog, akun, dan progres tetap tersimpan di Supabase.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-2">
            <Badge variant="outline">Versi 1.1.0</Badge>
            <Badge variant="muted">Android 7.0 ke atas</Badge>
            <Badge variant="muted">Package com.mangaku.reader</Badge>
            <Badge variant="secondary">WebView native</Badge>
          </div>

          <div className="mt-8 rounded-lg border border-border bg-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex size-12 items-center justify-center rounded-md bg-primary/10 text-primary">
                  <DeviceMobile className="size-6" aria-hidden="true" />
                </div>
                <div>
                  <p className="font-medium">MANGAKU untuk Android</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    APK bertanda tangan, ukuran sekitar 40 KB
                  </p>
                </div>
              </div>
              <Button asChild size="lg">
                <a href="/downloads/MANGAKU-v1.1.0.apk" download>
                  <DownloadSimple className="size-4" aria-hidden="true" />
                  Unduh APK
                </a>
              </Button>
            </div>
          </div>

          <section aria-labelledby="cara-install" className="mt-8">
            <h2 id="cara-install" className="font-display text-2xl font-semibold">
              Cara memasang
            </h2>
            <ol className="mt-4 divide-y divide-border border-y border-border">
              {[
                "Buka halaman ini di Chrome pada perangkat Android.",
                "Ketuk Unduh APK. Jika diminta, izinkan Chrome mengunduh file.",
                "Buka file MANGAKU-v1.1.0.apk dari notifikasi atau folder Download.",
                "Jika muncul peringatan, pilih Setelan lalu izinkan Chrome memasang aplikasi dari sumber ini.",
                "Ketuk Instal, tunggu selesai, lalu buka MANGAKU dari layar utama.",
                "Masuk dengan akun MANGAKU yang sama agar perpustakaan dan progres tersedia.",
              ].map((step, index) => (
                <li key={step}>
                  <div className="flex gap-4 py-3">
                    <span className="font-display text-xl text-primary">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <p className="text-sm leading-relaxed">{step}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section aria-labelledby="persyaratan" className="mt-8">
            <h2 id="persyaratan" className="font-display text-2xl font-semibold">
              Persyaratan
            </h2>
            <ul className="mt-3 space-y-2 text-sm leading-relaxed text-muted-foreground">
              <li>Android 7.0 atau lebih baru.</li>
              <li>Android System WebView yang tersedia di perangkat. Chrome tidak diperlukan.</li>
              <li>Koneksi internet untuk membuka katalog dan menyimpan progres.</li>
              <li>Izin pemasangan dari sumber tidak dikenal diaktifkan untuk Chrome.</li>
            </ul>
          </section>
        </div>

        <aside className="rounded-lg border border-border bg-card p-5">
          <ShieldCheck className="size-6 text-primary" aria-hidden="true" />
          <h2 className="mt-3 font-display text-xl font-semibold">Integritas file</h2>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            APK ditandatangani dengan kunci MANGAKU. Periksa checksum setelah mengunduh jika Anda
            ingin memastikan file tidak berubah.
          </p>
          <p className="mt-3 break-all rounded-sm bg-secondary p-2 font-mono text-[10px] leading-relaxed text-secondary-foreground">
            {checksum}
          </p>
          <a
            href="/downloads/MANGAKU-v1.1.0.apk.sha256"
            className="mt-3 inline-flex min-h-11 items-center text-xs font-medium text-primary link-underline"
          >
            Unduh file checksum
          </a>

          <div className="mt-5 border-t border-border pt-4">
            <p className="text-xs leading-relaxed text-muted-foreground">
              Lebih suka tanpa APK? MANGAKU juga dapat dipasang sebagai PWA melalui menu Chrome
              &gt; Install app.
            </p>
            <Link
              href="/"
              className="mt-2 inline-flex min-h-11 items-center text-sm font-medium text-primary link-underline"
            >
              Kembali ke beranda
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}

