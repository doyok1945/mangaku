import Link from "next/link";

import type { MangaWithMeta } from "@/types";
import { MangaCard } from "@/components/manga-card";
import { SectionHeading } from "@/components/section-heading";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { MANGADEX_WEB } from "@/lib/mangadex";
import { getReadableExternalManga } from "@/services/mangadex";

export async function ExternalCatalogSection() {
  let items: MangaWithMeta[] = [];

  try {
    items = await getReadableExternalManga(8);
  } catch {
    return (
      <section className="border-y border-border bg-card/35">
        <div className="container-page section-space">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-dashed border-border px-5 py-6">
            <div>
              <p className="font-medium">Koleksi online sedang tidak tersedia</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Katalog lokal tetap dapat digunakan. Coba muat ulang MangaDex beberapa saat lagi.
              </p>
            </div>
            <Button asChild variant="outline">
              <Link href="/explore?source=mangadex">Coba katalog MangaDex</Link>
            </Button>
          </div>
        </div>
      </section>
    );
  }

  if (items.length === 0) return null;

  return (
    <section className="border-y border-border bg-card/35">
      <div className="container-page section-space">
        <SectionHeading
          kicker="Koleksi online"
          title="Baru dapat dibaca dari MangaDex"
          description="Judul dengan chapter yang tersedia melalui MangaDex API. Setiap chapter tetap memuat kredit scanlation group."
          href="/explore?source=mangadex"
          actionLabel="Jelajahi katalog MangaDex"
        />
        <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-5">
          {items.map((manga, index) => (
            <MangaCard
              key={manga.id}
              manga={manga}
              priority={index < 2}
              sizes="(max-width: 640px) 45vw, (max-width: 1024px) 30vw, 210px"
            />
          ))}
        </div>
        <p className="mt-6 text-xs leading-relaxed text-muted-foreground">
          Sumber data dan gambar:{" "}
          <a
            href={MANGADEX_WEB}
            target="_blank"
            rel="noreferrer"
            className="font-medium text-primary link-underline"
          >
            MangaDex
          </a>
          . Hak cipta karya tetap milik pencipta dan scanlation group.
        </p>
      </div>
    </section>
  );
}

export function ExternalCatalogSkeleton() {
  return (
    <section className="border-y border-border bg-card/35" aria-hidden="true">
      <div className="container-page section-space">
        <Skeleton className="h-3 w-28" />
        <Skeleton className="mt-4 h-8 w-72 max-w-full" />
        <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index}>
              <Skeleton className="aspect-[2/3] w-full rounded-md" />
              <Skeleton className="mt-3 h-5 w-4/5" />
              <Skeleton className="mt-2 h-3 w-2/3" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
