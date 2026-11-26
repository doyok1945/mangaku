import Link from "next/link";

import { Button } from "@/components/ui/button";

export function ExternalMangaUnavailable({ slug }: { slug: string }) {
  return (
    <div className="container-page py-16 sm:py-20">
      <div className="mx-auto max-w-xl rounded-lg border border-dashed border-border px-5 py-10 text-center">
        <p className="font-display text-2xl font-semibold">MangaDex belum dapat dihubungi</p>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Data judul ini belum berhasil dimuat. Katalog lokal tetap tersedia. Coba lagi beberapa
          saat lagi.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Button asChild>
            <Link href={`/manga/${slug}`}>Coba lagi</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/explore?source=mangadex">Kembali ke katalog MangaDex</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
