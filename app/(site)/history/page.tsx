import type { Metadata } from "next";
import Link from "next/link";

import { ConfigNotice } from "@/components/config-notice";
import { EmptyState } from "@/components/empty-state";
import { ClearHistory } from "@/components/library/clear-history";
import { MangaCover } from "@/components/manga-cover";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  chapterPath,
  formatChapterNumber,
  formatDate,
  formatRelativeDate,
} from "@/lib/utils";
import { getHistory } from "@/services/library";

export const metadata: Metadata = {
  title: "Riwayat baca",
  description: "Chapter terakhir, progres, dan tombol lanjutkan untuk setiap judul yang dibaca.",
};

export default async function HistoryPage() {
  if (!isSupabaseConfigured) return <ConfigNotice />;

  const session = await requireUser("/history");
  const items = await getHistory(session.user.id);

  return (
    <div className="container-page py-10 sm:py-14">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <span className="h-px w-7 bg-primary" aria-hidden="true" />
            Jejak bacaan
          </p>
          <h1 className="mt-3 font-display text-4xl font-semibold leading-tight sm:text-5xl">
            Riwayat baca
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Kembali ke chapter dan halaman terakhir. Progres diperbarui otomatis saat Anda membaca.
          </p>
        </div>
        {items.length > 0 ? <ClearHistory /> : null}
      </div>

      {items.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            title="Belum ada riwayat"
            description="Buka chapter pertama dari katalog. Setelah itu, halaman terakhir akan muncul di sini."
            actionHref="/explore"
            actionLabel="Mulai dari katalog"
          />
        </div>
      ) : (
        <ol className="mt-7 divide-y divide-border border-y border-border">
          {items.map((item) => {
            const href = item.chapter
              ? chapterPath(item.manga.slug, item.chapter.chapter_number)
              : `/manga/${item.manga.slug}`;

            return (
              <li key={item.manga.id}>
                <article className="flex gap-4 py-4">
                  <Link
                    href={`/manga/${item.manga.slug}`}
                    className="w-16 shrink-0 self-start overflow-hidden rounded-[4px] border border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    aria-label={`Detail ${item.manga.title}`}
                  >
                    <MangaCover src={item.manga.cover_url} title={item.manga.title} sizes="64px" />
                  </Link>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link
                          href={`/manga/${item.manga.slug}`}
                          className="line-clamp-1 font-display text-lg font-semibold hover:text-primary"
                        >
                          {item.manga.title}
                        </Link>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {item.chapter
                            ? `Chapter ${formatChapterNumber(item.chapter.chapter_number)}`
                            : "Chapter tidak tersedia"}
                          {" · "}halaman {item.pageNumber}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          <time dateTime={item.lastReadAt}>{formatRelativeDate(item.lastReadAt)}</time>
                          {" · "}
                          {formatDate(item.lastReadAt, true)}
                        </p>
                      </div>
                      <Button asChild variant="outline" size="sm">
                        <Link href={href}>Lanjutkan</Link>
                      </Button>
                    </div>

                    <div className="mt-3 flex items-center gap-3">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-secondary">
                        <div
                          className="h-full rounded-full bg-primary"
                          style={{
                            width: `${Math.min(Math.max(item.progressPercentage, 0), 100)}%`,
                          }}
                          aria-hidden="true"
                        />
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {Math.round(item.progressPercentage)}%
                      </span>
                    </div>
                  </div>
                </article>
              </li>
            );
          })}
        </ol>
      )}

      {items.length >= 100 ? (
        <p className="mt-5 text-xs text-muted-foreground">
          Menampilkan 100 riwayat terbaru. Riwayat yang lebih lama tetap tersimpan.
        </p>
      ) : null}
    </div>
  );
}
