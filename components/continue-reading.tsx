import Link from "next/link";

import type { ContinueReadingItem } from "@/types";
import { MangaCover } from "@/components/manga-cover";
import { chapterPath, formatChapterNumber, formatRelativeDate } from "@/lib/utils";

export function ContinueReading({ items }: { items: ContinueReadingItem[] }) {
  if (items.length === 0) return null;

  return (
    <section className="border-b border-border bg-card/50">
      <div className="container-page py-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-muted-foreground">Kembali ke halaman terakhir</p>
            <h2 className="mt-1 font-display text-2xl font-semibold">Lanjutkan bacaan</h2>
          </div>
          <Link href="/history" className="text-sm font-medium text-primary link-underline">
            Lihat semua riwayat
          </Link>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => {
            const href = item.chapter
              ? chapterPath(item.manga.slug, item.chapter.chapter_number)
              : `/manga/${item.manga.slug}`;

            return (
              <article
                key={item.manga.id}
                className="flex gap-3 rounded-lg border border-border bg-background p-3"
              >
                <Link
                  href={`/manga/${item.manga.slug}`}
                  className="w-16 shrink-0 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  aria-label={`Detail ${item.manga.title}`}
                >
                  <MangaCover src={item.manga.cover_url} title={item.manga.title} sizes="64px" />
                </Link>
                <div className="flex min-w-0 flex-1 flex-col">
                  <Link
                    href={`/manga/${item.manga.slug}`}
                    className="line-clamp-1 font-medium hover:text-primary"
                  >
                    {item.manga.title}
                  </Link>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {item.chapter
                      ? `Chapter ${formatChapterNumber(item.chapter.chapter_number)}`
                      : "Belum ada chapter"}
                    {item.chapter ? ` · halaman ${item.pageNumber}` : ""}
                  </p>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-secondary">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${Math.min(Math.max(item.progressPercentage, 0), 100)}%` }}
                      aria-hidden="true"
                    />
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <span className="text-[11px] text-muted-foreground">
                      {formatRelativeDate(item.updatedAt)}
                    </span>
                    <Link
                      href={href}
                      className="inline-flex min-h-11 items-center text-xs font-medium text-primary link-underline"
                    >
                      Lanjutkan
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
