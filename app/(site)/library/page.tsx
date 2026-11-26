import type { Metadata } from "next";
import Link from "next/link";

import { ConfigNotice } from "@/components/config-notice";
import { EmptyState } from "@/components/empty-state";
import { LibraryCard } from "@/components/library/library-card";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getLibrary } from "@/services/library";
import type { LibraryStatus } from "@/types";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Perpustakaan",
  description: "Rak pribadi Anda untuk judul yang disimpan, sedang dibaca, dan selesai.",
};

const shelves = [
  { value: "all", label: "Semua" },
  { value: "reading", label: "Sedang dibaca" },
  { value: "updated", label: "Baru diperbarui" },
  { value: "plan_to_read", label: "Ingin dibaca" },
  { value: "completed", label: "Selesai" },
  { value: "on_hold", label: "Ditunda" },
] as const;

function isNewChapter(
  latestPublishedAt: string | null,
  lastReadAt: string | null,
  latestChapterId: string | null,
  readChapterId: string | null,
) {
  if (!latestPublishedAt) return false;
  if (latestChapterId && latestChapterId === readChapterId) return false;
  if (!lastReadAt) return true;
  return new Date(latestPublishedAt).getTime() > new Date(lastReadAt).getTime();
}

export default async function LibraryPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  if (!isSupabaseConfigured) return <ConfigNotice />;

  const session = await requireUser("/library");
  const params = await searchParams;
  const activeShelf = shelves.some((shelf) => shelf.value === params.status)
    ? params.status!
    : "all";

  const items = await getLibrary(session.user.id, "all");

  const withFlags = items.map((item) => ({
    item,
    hasNewChapter: isNewChapter(
      item.latestChapter?.published_at ?? null,
      item.progress?.updated_at ?? null,
      item.latestChapter?.id ?? null,
      item.chapter?.id ?? null,
    ),
  }));

  const counts = {
    all: withFlags.length,
    reading: withFlags.filter(({ item }) => item.status === "reading").length,
    updated: withFlags.filter(({ hasNewChapter }) => hasNewChapter).length,
    plan_to_read: withFlags.filter(({ item }) => item.status === "plan_to_read").length,
    completed: withFlags.filter(({ item }) => item.status === "completed").length,
    on_hold: withFlags.filter(({ item }) => item.status === "on_hold").length,
  };

  const visible = withFlags.filter(({ item, hasNewChapter }) => {
    if (activeShelf === "all") return true;
    if (activeShelf === "updated") return hasNewChapter;
    return item.status === (activeShelf as LibraryStatus);
  });

  return (
    <div className="container-page py-10 sm:py-14">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <span className="h-px w-7 bg-primary" aria-hidden="true" />
            Rak pribadi
          </p>
          <h1 className="mt-3 font-display text-4xl font-semibold leading-tight sm:text-5xl">
            Perpustakaan
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Semua judul yang Anda simpan, kelola status baca, dan lanjutkan dari halaman terakhir.
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href="/history">Lihat riwayat baca</Link>
        </Button>
      </div>

      <div className="mt-7 flex gap-1 overflow-x-auto border-b border-border pb-px scrollbar-none" role="navigation" aria-label="Filter rak">
        {shelves.map((shelf) => {
          const active = activeShelf === shelf.value;
          const count = counts[shelf.value];
          return (
            <Link
              key={shelf.value}
              href={shelf.value === "all" ? "/library" : `/library?status=${shelf.value}`}
              aria-current={active ? "page" : undefined}
              className={cn(
                "inline-flex min-h-11 shrink-0 items-center gap-1.5 border-b-2 px-3 text-sm font-medium",
                active
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {shelf.label}
              <span className="text-xs text-muted-foreground">{count}</span>
            </Link>
          );
        })}
      </div>

      {visible.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            title={
              items.length === 0
                ? "Rak Anda masih kosong"
                : activeShelf === "updated"
                  ? "Belum ada chapter baru"
                  : "Belum ada judul di rak ini"
            }
            description={
              items.length === 0
                ? "Simpan judul dari halaman detail atau mulai membaca. Progres otomatis memasukkan judul ke rak Sedang dibaca."
                : activeShelf === "updated"
                  ? "Chapter baru akan muncul di sini setelah ada rilis yang lebih baru dari bacaan terakhir Anda."
                  : "Ubah status judul dari rak lain atau jelajahi katalog untuk menambah koleksi."
            }
            actionHref={activeShelf === "all" ? "/explore" : "/library"}
            actionLabel={activeShelf === "all" ? "Jelajahi katalog" : "Lihat semua rak"}
          />
        </div>
      ) : (
        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          {visible.map(({ item, hasNewChapter }) => (
            <LibraryCard key={item.manga.id} item={item} hasNewChapter={hasNewChapter} />
          ))}
        </div>
      )}
    </div>
  );
}
