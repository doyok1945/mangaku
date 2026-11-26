import Link from "next/link";

import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main id="main" className="flex min-h-dvh flex-col px-6 py-6">
      <Logo />
      <div className="m-auto w-full max-w-lg">
        <p className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
          <span className="h-px w-7 bg-primary" aria-hidden="true" />
          404
        </p>
        <h1 className="mt-4 font-display text-4xl font-semibold leading-tight sm:text-5xl">
          Halaman ini tidak ada di rak.
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          Alamat mungkin berubah, judul sudah dihapus, atau chapter belum diterbitkan. Kembali ke
          katalog untuk mencari judul lain.
        </p>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row">
          <Button asChild>
            <Link href="/explore">Buka katalog</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/">Kembali ke beranda</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
