import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { AdminPageHeader } from "@/components/admin/page-header";
import { ChapterPagesManager } from "@/components/admin/chapter-pages-manager";
import { Button } from "@/components/ui/button";
import { getCurrentUser, requireAdmin } from "@/lib/auth";
import { getAdminChapter } from "@/services/admin";
import { chapterPath, formatChapterNumber } from "@/lib/utils";

type PageProps = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const session = await getCurrentUser();
  if (session?.profile?.role !== "admin") return { title: "Admin" };

  const { id } = await params;
  const detail = await getAdminChapter(id);
  return {
    title: detail
      ? `${detail.manga.title} chapter ${formatChapterNumber(detail.chapter.chapter_number)}`
      : "Chapter tidak ditemukan",
  };
}

export default async function AdminChapterPage({ params }: PageProps) {
  await requireAdmin();
  const { id } = await params;
  const detail = await getAdminChapter(id);
  if (!detail) notFound();

  return (
    <div>
      <AdminPageHeader
        kicker={detail.manga.title}
        title={`Chapter ${formatChapterNumber(detail.chapter.chapter_number)}`}
        description={
          detail.chapter.title ||
          `${detail.pages.length} halaman. Atur urutan, hapus halaman, atau hapus chapter.`
        }
        actions={
          <>
            <Button asChild variant="outline">
              <Link href="/admin/chapters">Kembali</Link>
            </Button>
            <Button asChild>
              <Link
                href={chapterPath(detail.manga.slug, detail.chapter.chapter_number)}
                target="_blank"
                rel="noreferrer"
              >
                Buka reader
              </Link>
            </Button>
          </>
        }
      />

      <div className="mt-6">
        <ChapterPagesManager
          chapter={detail.chapter}
          mangaTitle={detail.manga.title}
          pages={detail.pages}
        />
      </div>
    </div>
  );
}
