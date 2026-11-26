import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "@phosphor-icons/react/dist/ssr";

import { AdminPageHeader } from "@/components/admin/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth";
import { getAdminChapters } from "@/services/admin";
import { formatChapterNumber, formatDate } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Chapter",
};

export default async function AdminChaptersPage() {
  await requireAdmin();
  const chapters = await getAdminChapters();

  return (
    <div>
      <AdminPageHeader
        kicker="Katalog"
        title="Kelola chapter"
        description="Chapter terbaru dari seluruh katalog. Buka satu chapter untuk mengatur urutan halaman atau menghapusnya."
        actions={
          <Button asChild>
            <Link href="/admin/chapters/new">
              <Plus className="size-4" aria-hidden="true" />
              Unggah chapter
            </Link>
          </Button>
        }
      />

      {chapters.length === 0 ? (
        <div className="mt-8 rounded-lg border border-dashed border-border px-6 py-12 text-center">
          <p className="font-display text-2xl font-semibold">Belum ada chapter</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            Unggah chapter pertama setelah manga tersedia. Setiap chapter membutuhkan minimal satu
            halaman.
          </p>
          <Button asChild className="mt-5">
            <Link href="/admin/chapters/new">Unggah chapter</Link>
          </Button>
        </div>
      ) : (
        <ul className="mt-6 divide-y divide-border border-y border-border">
          {chapters.map((chapter) => (
            <li key={chapter.id}>
              <div className="flex flex-wrap items-center gap-4 py-4">
                <div className="w-14 shrink-0">
                  <p className="font-display text-2xl text-primary">
                    {formatChapterNumber(chapter.chapter_number)}
                  </p>
                  <p className="text-[10px] text-muted-foreground">chapter</p>
                </div>
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/admin/chapters/${chapter.id}`}
                    className="line-clamp-1 font-medium hover:text-primary"
                  >
                    {chapter.title || `Chapter ${formatChapterNumber(chapter.chapter_number)}`}
                  </Link>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {chapter.manga?.title ?? "Manga tidak ditemukan"} · {chapter.pageCount} halaman ·{" "}
                    {formatDate(chapter.published_at, true)}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1">
                  {chapter.pageCount === 0 ? (
                    <Badge variant="destructive">Tanpa halaman</Badge>
                  ) : null}
                  <Button asChild variant="outline" size="sm">
                    <Link href={`/admin/chapters/${chapter.id}`}>Kelola halaman</Link>
                  </Button>
                  {chapter.manga ? (
                    <Button asChild variant="ghost" size="sm">
                      <Link href={`/read/${chapter.manga.slug}/${chapter.chapter_number}`} target="_blank" rel="noreferrer">
                        Baca
                      </Link>
                    </Button>
                  ) : null}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {chapters.length >= 100 ? (
        <p className="mt-4 text-xs text-muted-foreground">
          Menampilkan 100 chapter terbaru. Chapter lama tetap dapat dikelola melalui manga terkait.
        </p>
      ) : null}
    </div>
  );
}
