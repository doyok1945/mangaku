import Link from "next/link";
import type { Metadata } from "next";

import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Sedang offline",
};

export default function OfflinePage() {
  return (
    <main id="main" className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <Logo href="/" />
      <p className="mt-8 font-display text-3xl">Koneksi sedang terputus</p>
      <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted-foreground">
        Halaman ini tersimpan untuk dibuka saat offline. Sambungkan kembali internet untuk
        memuat katalog dan melanjutkan bacaan.
      </p>
      <Button asChild className="mt-6">
        <Link href="/">Coba buka beranda</Link>
      </Button>
    </main>
  );
}
